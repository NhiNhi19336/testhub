package com.tuehi.testhub.shell;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.io.InputStream;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import rikka.shizuku.Shizuku;
import rikka.shizuku.ShizukuRemoteProcess;

/**
 * TestHub: chạy lệnh quyền shell (uid 2000) qua Shizuku để kiểm thử app khác ngay trên điện thoại,
 * liệt kê app kèm icon thật, giữ phiên kiểm thử chạy khi app đang test ở phía trước.
 */
@CapacitorPlugin(name = "TestHubShell")
public class TestHubShellPlugin extends Plugin {

    static final String MANAGER = "moe.shizuku.privileged.api";
    static final int REQ = 7311;
    static final int MAX_OUT = 16 * 1024 * 1024;

    private final ExecutorService pool = Executors.newCachedThreadPool();
    private PluginCall pending;
    private static Method newProcess;

    private final Shizuku.OnRequestPermissionResultListener onResult = (code, result) -> {
        if (code != REQ) return;
        PluginCall c = pending;
        pending = null;
        if (c != null) c.resolve(new JSObject().put("granted", result == PackageManager.PERMISSION_GRANTED));
    };

    @Override
    public void load() {
        Shizuku.addRequestPermissionResultListener(onResult);
    }

    @Override
    protected void handleOnDestroy() {
        Shizuku.removeRequestPermissionResultListener(onResult);
        pool.shutdownNow();
    }

    private static boolean ready() {
        try {
            return Shizuku.pingBinder() && !Shizuku.isPreV11() && Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();
        boolean installed;
        try {
            pm.getPackageInfo(MANAGER, 0);
            installed = true;
        } catch (Throwable t) {
            installed = false;
        }
        boolean running = false, old = false, granted = false;
        int version = -1;
        try {
            running = Shizuku.pingBinder();
            if (running) {
                version = Shizuku.getVersion();
                old = Shizuku.isPreV11();
                granted = !old && Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED;
            }
        } catch (Throwable ignored) {}
        String self = ctx.getPackageName(), home = "";
        Intent li = pm.getLaunchIntentForPackage(self);
        ComponentName cn = li == null ? null : li.getComponent();
        if (cn != null) home = cn.flattenToShortString();
        call.resolve(new JSObject()
            .put("installed", installed || running)
            .put("running", running)
            .put("old", old)
            .put("granted", granted)
            .put("version", version)
            .put("sdk", Build.VERSION.SDK_INT)
            .put("model", Build.MANUFACTURER + " " + Build.MODEL)
            .put("self", self)
            .put("home", home));
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        try {
            if (!Shizuku.pingBinder()) { call.reject("Shizuku chưa chạy", "NOT_RUNNING"); return; }
            if (Shizuku.isPreV11()) { call.reject("Shizuku quá cũ, hãy cập nhật", "OLD"); return; }
            if (Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) {
                call.resolve(new JSObject().put("granted", true));
                return;
            }
            if (pending != null) pending.resolve(new JSObject().put("granted", false));
            pending = call;
            Shizuku.requestPermission(REQ);
        } catch (Throwable t) {
            call.reject(String.valueOf(t.getMessage()), "ERR");
        }
    }

    /** exec({cmd, timeout=60000, as='text'|'b64'|'jpeg', maxWidth=720}) -> {code, out, err, timedOut, ms} */
    @PluginMethod
    public void exec(PluginCall call) {
        final String cmd = call.getString("cmd", "");
        final long timeout = Math.max(1000L, call.getLong("timeout", 60000L));
        final String as = call.getString("as", "text");
        final int maxW = call.getInt("maxWidth", 720);
        if (cmd == null || cmd.isEmpty()) { call.reject("thiếu cmd"); return; }
        pool.execute(() -> {
            if (!ready()) { call.reject("Shizuku chưa chạy hoặc chưa cấp quyền", "NOT_READY"); return; }
            long t0 = System.currentTimeMillis();
            ShizukuRemoteProcess p = null;
            try {
                p = spawn(new String[] { "sh", "-c", cmd });
                final InputStream so = p.getInputStream(), se = p.getErrorStream();
                Future<byte[]> fo = pool.submit(() -> drain(so));
                Future<byte[]> fe = pool.submit(() -> drain(se));
                boolean done = p.waitForTimeout(timeout, TimeUnit.MILLISECONDS);
                if (!done) p.destroy();
                byte[] out = get(fo), err = get(fe);
                JSObject r = new JSObject()
                    .put("code", done ? p.exitValue() : -1)
                    .put("timedOut", !done)
                    .put("err", new String(err, StandardCharsets.UTF_8))
                    .put("ms", System.currentTimeMillis() - t0);
                if ("jpeg".equals(as)) r.put("out", jpeg(out, maxW));
                else if ("b64".equals(as)) r.put("out", Base64.encodeToString(out, Base64.NO_WRAP));
                else r.put("out", new String(out, StandardCharsets.UTF_8));
                call.resolve(r);
            } catch (Throwable t) {
                if (p != null) try { p.destroy(); } catch (Throwable ignored) {}
                Throwable c = t.getCause() != null ? t.getCause() : t;
                call.reject(c.getClass().getSimpleName() + ": " + c.getMessage(), "EXEC");
            }
        });
    }

    /** listApps({icons=true, size=96}) -> {apps:[{package,label,system,icon}]} : app có biểu tượng trên màn hình chính */
    @PluginMethod
    public void listApps(PluginCall call) {
        final boolean icons = call.getBoolean("icons", true);
        final int size = Math.max(32, Math.min(call.getInt("size", 96), 192));
        pool.execute(() -> {
            try {
                Context ctx = getContext();
                PackageManager pm = ctx.getPackageManager();
                Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> list = pm.queryIntentActivities(q, 0);
                Set<String> seen = new HashSet<>();
                JSArray arr = new JSArray();
                String self = ctx.getPackageName();
                for (ResolveInfo ri : list) {
                    String pkg = ri.activityInfo.packageName;
                    if (pkg.equals(self) || !seen.add(pkg)) continue;
                    ApplicationInfo ai = ri.activityInfo.applicationInfo;
                    JSObject o = new JSObject()
                        .put("package", pkg)
                        .put("label", String.valueOf(ri.loadLabel(pm)))
                        .put("system", (ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0 && (ai.flags & ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) == 0);
                    if (icons) {
                        try { o.put("icon", png(ri.loadIcon(pm), size)); } catch (Throwable ignored) {}
                    }
                    arr.put(o);
                }
                call.resolve(new JSObject().put("apps", arr));
            } catch (Throwable t) {
                call.reject(String.valueOf(t.getMessage()));
            }
        });
    }

    /** keepAlive({on=true, text}) : thông báo "đang kiểm thử" + giữ TestHub chạy khi app đang test ở phía trước */
    @PluginMethod
    public void keepAlive(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(ctx, TestHubRunService.class).putExtra("text", call.getString("text", ""));
        try {
            if (call.getBoolean("on", true)) {
                if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i);
                else ctx.startService(i);
            } else {
                ctx.stopService(i);
            }
            call.resolve();
        } catch (Throwable t) {
            call.reject(String.valueOf(t.getMessage()));
        }
    }

    /** tempWrite({b64, append}) : ghi dần file tải lên (từng khúc base64) vào bộ nhớ đệm của app */
    @PluginMethod
    public void tempWrite(PluginCall call) {
        final String b64 = call.getString("b64", "");
        final boolean append = call.getBoolean("append", false);
        pool.execute(() -> {
            File f = new File(getContext().getCacheDir(), "th-upload.bin");
            try (FileOutputStream o = new FileOutputStream(f, append)) {
                o.write(Base64.decode(b64, Base64.DEFAULT));
                call.resolve(new JSObject().put("size", f.length()));
            } catch (Throwable t) {
                call.reject(String.valueOf(t.getMessage()));
            }
        });
    }

    /** installApk() : cài file vừa ghi — .apk, hoặc gói APK tách phần (.apks/.xapk/.apkm) → {ok, package, out} */
    @PluginMethod
    public void installApk(PluginCall call) {
        pool.execute(() -> {
            File src = new File(getContext().getCacheDir(), "th-upload.bin");
            File dir = new File(getContext().getCacheDir(), "th-splits");
            List<File> parts = new ArrayList<>();
            try {
                if (!ready()) { call.reject("Shizuku chưa chạy hoặc chưa cấp quyền", "NOT_READY"); return; }
                boolean single = false;
                try (ZipFile z = new ZipFile(src)) {
                    if (z.getEntry("AndroidManifest.xml") != null) single = true;
                    else if (z.getEntry("base/manifest/AndroidManifest.xml") != null) { call.resolve(new JSObject().put("ok", false).put("out", "File .aab phải đổi sang APK trước (cần Java) — dùng máy chủ TestHub trên PC, hoặc build APK.")); return; }
                    else {
                        dir.mkdirs();
                        List<String> names = new ArrayList<>();
                        boolean hasSplits = false;
                        for (Enumeration<? extends ZipEntry> e = z.entries(); e.hasMoreElements(); ) {
                            ZipEntry en = e.nextElement();
                            if (!en.isDirectory() && en.getName().toLowerCase().endsWith(".apk")) { names.add(en.getName()); if (en.getName().startsWith("splits/")) hasSplits = true; }
                        }
                        int i = 0;
                        for (String n : names) {
                            if (hasSplits && !n.startsWith("splits/")) continue;   // APKS của bundletool: bỏ standalones/
                            File out = new File(dir, (i++) + ".apk");
                            try (InputStream in = z.getInputStream(z.getEntry(n)); FileOutputStream o = new FileOutputStream(out)) { copy(in, o); }
                            parts.add(out);
                        }
                    }
                } catch (java.util.zip.ZipException ze) {
                    call.resolve(new JSObject().put("ok", false).put("out", "file không phải gói Android (APK/APKS/XAPK/APKM)")); return;
                }
                if (single) parts.add(src);
                if (parts.isEmpty()) { call.resolve(new JSObject().put("ok", false).put("out", "không thấy APK nào trong gói")); return; }
                String pkg = "";
                for (File f : parts) {
                    PackageInfo pi = getContext().getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
                    if (pi != null) { pkg = pi.packageName; break; }
                }
                StringBuilder log = new StringBuilder();
                boolean ok;
                if (parts.size() == 1) {
                    ok = pipe("pm install -r -t -S " + parts.get(0).length(), parts.get(0), log);
                } else {
                    StringBuilder cr = new StringBuilder();
                    pipe("pm install-create -r -t", null, cr);
                    java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\[(\\d+)\\]").matcher(cr);
                    if (!m.find()) { call.resolve(new JSObject().put("ok", false).put("out", "tạo phiên cài lỗi: " + cr)); return; }
                    String sid = m.group(1);
                    ok = true;
                    for (int k = 0; k < parts.size() && ok; k++) ok = pipe("pm install-write -S " + parts.get(k).length() + " " + sid + " " + k + ".apk -", parts.get(k), log);
                    ok = ok && pipe("pm install-commit " + sid, null, log);
                    if (!ok) pipe("pm install-abandon " + sid, null, new StringBuilder());
                }
                String out = log.toString().trim();
                ok = ok && out.contains("Success");
                if (!ok && (out.contains("UPDATE_INCOMPATIBLE") || out.contains("SIGNATURES"))) out = "Máy đang có bản cùng tên ký bằng khoá khác (vd bản từ Play). Gỡ bản cũ rồi cài lại.";
                call.resolve(new JSObject().put("ok", ok).put("package", pkg).put("out", out));
            } catch (Throwable t) {
                call.reject(t.getClass().getSimpleName() + ": " + t.getMessage(), "INSTALL");
            } finally {
                src.delete();
                for (File f : parts) f.delete();
                dir.delete();
            }
        });
    }

    /** chạy lệnh, đổ file (nếu có) vào stdin, gom stdout+stderr vào log; true nếu exit 0 */
    private boolean pipe(String cmd, File stdin, StringBuilder log) throws Exception {
        ShizukuRemoteProcess p = spawn(new String[] { "sh", "-c", cmd });
        final InputStream so = p.getInputStream(), se = p.getErrorStream();
        Future<byte[]> fo = pool.submit(() -> drain(so));
        Future<byte[]> fe = pool.submit(() -> drain(se));
        try (OutputStream os = p.getOutputStream()) {
            if (stdin != null) try (FileInputStream in = new FileInputStream(stdin)) { copy(in, os); }
        }
        boolean done = p.waitForTimeout(300, TimeUnit.SECONDS);
        if (!done) p.destroy();
        log.append(new String(get(fo), StandardCharsets.UTF_8)).append(new String(get(fe), StandardCharsets.UTF_8)).append('\n');
        return done && p.exitValue() == 0;
    }

    private static void copy(InputStream in, OutputStream out) throws Exception {
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
    }

    private static ShizukuRemoteProcess spawn(String[] cmd) throws Exception {
        if (newProcess == null) {
            Method m = Shizuku.class.getDeclaredMethod("newProcess", String[].class, String[].class, String.class);
            m.setAccessible(true);
            newProcess = m;
        }
        return (ShizukuRemoteProcess) newProcess.invoke(null, cmd, null, null);
    }

    private static byte[] drain(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[65536];
        int n;
        try {
            while ((n = in.read(buf)) > 0) if (b.size() < MAX_OUT) b.write(buf, 0, Math.min(n, MAX_OUT - b.size()));
        } finally {
            try { in.close(); } catch (Throwable ignored) {}
        }
        return b.toByteArray();
    }

    private static byte[] get(Future<byte[]> f) {
        try {
            return f.get(5, TimeUnit.SECONDS);
        } catch (Throwable t) {
            f.cancel(true);
            return new byte[0];
        }
    }

    private static String jpeg(byte[] png, int maxW) {
        Bitmap b = BitmapFactory.decodeByteArray(png, 0, png.length);
        if (b == null) return "";
        if (b.getWidth() > maxW) {
            Bitmap s = Bitmap.createScaledBitmap(b, maxW, Math.round(b.getHeight() * (maxW / (float) b.getWidth())), true);
            b.recycle();
            b = s;
        }
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 72, o);
        b.recycle();
        return "data:image/jpeg;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }

    private static String png(Drawable d, int size) {
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        d.setBounds(0, 0, size, size);
        d.draw(c);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, o);
        b.recycle();
        return "data:image/png;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }
}
