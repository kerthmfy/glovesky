package com.personal.glovesky;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.ConnectException;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

// WebView shell around the shared web/ UI. All data lives on the phone (files dir);
// the Mac hub is reached only when the user taps "Sync now" (or on launch, once paired).
public class MainActivity extends Activity {
    private static final int REQUEST_FILE = 4321;
    private WebView web;
    private File stateFile;
    private SharedPreferences prefs;
    private ValueCallback<Uri[]> filePathCallback;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        stateFile = new File(getFilesDir(), "data.json");
        prefs = getSharedPreferences("glovesky", MODE_PRIVATE);

        web = new WebView(this);
        web.setBackgroundColor(getResources().getColor(R.color.paper));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), REQUEST_FILE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");

        setContentView(web);
        web.loadUrl("file:///android_asset/web/index.html");
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQUEST_FILE && filePathCallback != null) {
            filePathCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            filePathCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private String readText(InputStream in) throws IOException {
        if (in == null) return "";
        StringBuilder sb = new StringBuilder();
        BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
        try {
            char[] buf = new char[8192];
            int n;
            while ((n = br.read(buf)) > 0) sb.append(buf, 0, n);
        } finally {
            br.close();
        }
        return sb.toString();
    }

    private class Bridge {
        @JavascriptInterface
        public String loadState() {
            try {
                if (!stateFile.exists() || stateFile.length() == 0) return "";
                FileInputStream in = new FileInputStream(stateFile);
                try {
                    return readText(in);
                } finally {
                    in.close();
                }
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void saveState(String json) {
            if (json == null) return;
            byte[] data = json.getBytes(StandardCharsets.UTF_8);
            File tmp = new File(getFilesDir(), "data.json.tmp");
            try {
                FileOutputStream out = new FileOutputStream(tmp);
                try {
                    out.write(data);
                    out.flush();
                    out.getFD().sync();
                } finally {
                    out.close();
                }
                if (stateFile.exists()) stateFile.delete();
                if (!tmp.renameTo(stateFile)) {
                    // rename can fail if the target is in use; fall back to a direct write
                    FileOutputStream direct = new FileOutputStream(stateFile);
                    try {
                        direct.write(data);
                    } finally {
                        direct.close();
                    }
                    tmp.delete();
                }
            } catch (Exception e) {
                // Best effort: a failed write leaves the previous data.json intact.
            }
        }

        @JavascriptInterface
        public String deviceId() {
            String id = prefs.getString("deviceId", "");
            if (id == null || id.isEmpty()) {
                id = "android-" + UUID.randomUUID().toString().toLowerCase();
                prefs.edit().putString("deviceId", id).apply();
            }
            return id;
        }

        @JavascriptInterface
        public String saveBackup(String filename, String json) {
            String name = (filename == null || filename.isEmpty()) ? "glovesky-backup.json" : filename;
            name = name.replace('/', '_').replace('\\', '_');
            try {
                File dir = getExternalFilesDir(null);
                if (dir == null) dir = getFilesDir();
                if (!dir.exists()) dir.mkdirs();
                File out = new File(dir, name);
                FileOutputStream os = new FileOutputStream(out);
                try {
                    os.write((json == null ? "{}" : json).getBytes(StandardCharsets.UTF_8));
                } finally {
                    os.close();
                }
                return out.getAbsolutePath();
            } catch (Exception e) {
                throw new IllegalStateException("backup_failed");
            }
        }

        @JavascriptInterface
        public String sync(String host, int port, String code, String recordsJson) {
            JSONObject out = new JSONObject();
            HttpURLConnection conn = null;
            try {
                String h = host == null ? "" : host.trim();
                if (h.isEmpty()) {
                    out.put("ok", false);
                    out.put("error", "connect");
                    return out.toString();
                }
                JSONArray records;
                try {
                    records = new JSONArray(recordsJson == null || recordsJson.isEmpty() ? "[]" : recordsJson);
                } catch (Exception e) {
                    records = new JSONArray();
                }
                JSONObject body = new JSONObject();
                body.put("code", code == null ? "" : code);
                body.put("records", records);

                URL url = new URL("http://" + h + ":" + port + "/api/v1/sync");
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(4000);
                conn.setReadTimeout(20000);
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setUseCaches(false);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                conn.setRequestProperty("Accept", "application/json");
                conn.setRequestProperty("x-pair-code", code == null ? "" : code);

                byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
                conn.setFixedLengthStreamingMode(payload.length);
                OutputStream os = conn.getOutputStream();
                try {
                    os.write(payload);
                    os.flush();
                } finally {
                    os.close();
                }

                int status = conn.getResponseCode();
                InputStream in = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                String text = readText(in);

                if (status == 401) {
                    out.put("ok", false);
                    out.put("error", "wrong_pair_code");
                    return out.toString();
                }
                if (status != 200) {
                    out.put("ok", false);
                    out.put("error", "bad_response");
                    return out.toString();
                }

                JSONObject resp = new JSONObject(text);
                if (!resp.optBoolean("ok", false)) {
                    out.put("ok", false);
                    out.put("error", "bad_response");
                    return out.toString();
                }
                JSONArray merged = resp.optJSONArray("records");
                out.put("ok", true);
                out.put("records", merged == null ? new JSONArray() : merged);
                out.put("serverTime", resp.optLong("serverTime", 0L));
                return out.toString();
            } catch (SocketTimeoutException e) {
                try { out.put("ok", false); out.put("error", "timeout"); } catch (Exception ignored) { }
                return out.toString();
            } catch (ConnectException e) {
                try { out.put("ok", false); out.put("error", "connect"); } catch (Exception ignored) { }
                return out.toString();
            } catch (Exception e) {
                try { out.put("ok", false); out.put("error", "connect"); } catch (Exception ignored) { }
                return out.toString();
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
    }
}
