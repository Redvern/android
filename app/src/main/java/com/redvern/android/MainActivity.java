package com.redvern.android;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ImageButton;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.widget.PopupMenu;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends AppCompatActivity {
    private static final String HOME_URL = "https://flackle.com/app";
    private static final String DESKTOP_USER_AGENT =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    + "(KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
    private static final int REQUEST_FILE = 4201;
    private static final int REQUEST_MEDIA = 4202;

    private WebView webView;
    private ImageButton back;
    private ProgressBar progressBar;
    private View errorView;
    private TextView errorMessage;
    private View offlineBanner;
    private TextView offlineMessage;

    @Nullable private ValueCallback<Uri[]> fileCallback;
    @Nullable private PermissionRequest pendingPermission;
    @Nullable private String mobileMode;
    @Nullable private String mods;
    @Nullable private WebView popupWebView;

    private boolean loadedOnce = false;
    private boolean loadFailed = false;

    private final Runnable closeIdlePopup = () -> {
        WebView popup = popupWebView;
        if (popup != null) closePopup(popup);
    };

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        getWindow().setStatusBarColor(ContextCompat.getColor(this, R.color.redvern_bg));
        getWindow().setNavigationBarColor(ContextCompat.getColor(this, R.color.redvern_bg));

        ImageButton reload = findViewById(R.id.reload);
        ImageButton more = findViewById(R.id.more);
        back = findViewById(R.id.back);
        progressBar = findViewById(R.id.progress);
        webView = findViewById(R.id.web_view);
        errorView = findViewById(R.id.error_view);
        errorMessage = findViewById(R.id.error_message);
        offlineBanner = findViewById(R.id.offline_banner);
        offlineMessage = findViewById(R.id.offline_message);

        View errorRetry = findViewById(R.id.error_retry);
        View offlineRetry = findViewById(R.id.offline_retry);

        reload.setOnClickListener(v -> retry());
        more.setOnClickListener(this::showMenu);
        back.setOnClickListener(v -> goBack());
        errorRetry.setOnClickListener(v -> retry());
        offlineRetry.setOnClickListener(v -> retry());

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                goBack();
            }
        });

        mobileMode = readAsset("MobileMode.js");
        mods = readAsset("RedvernMods.js");
        setupWebView();
        loadHome();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSafeBrowsingEnabled(true);
        settings.setUserAgentString(DESKTOP_USER_AGENT + " Redvern-Android/" + BuildConfig.VERSION_NAME);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setBackgroundColor(ContextCompat.getColor(this, R.color.redvern_bg));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setWebViewClient(new RedvernClient());
        webView.setWebChromeClient(new RedvernChromeClient());
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (ActivityNotFoundException | IllegalArgumentException e) {
                Toast.makeText(this, R.string.download_error, Toast.LENGTH_LONG).show();
            }
        });

    }

    private void loadHome() {
        if (webView == null) return;
        loadFailed = false;
        errorView.setVisibility(View.GONE);
        offlineBanner.setVisibility(View.GONE);
        progressBar.setVisibility(View.VISIBLE);
        progressBar.setProgress(0);
        webView.loadUrl(HOME_URL);
    }

    private void retry() {
        if (webView == null) return;
        loadFailed = false;
        errorView.setVisibility(View.GONE);
        offlineBanner.setVisibility(View.GONE);
        String current = webView.getUrl();
        if (current == null || current.equals("about:blank")) {
            webView.loadUrl(HOME_URL);
        } else {
            webView.reload();
        }
    }

    private void injectMods() {
        if (webView != null && mods != null) {
            // The flag only changes the runtime label in the settings panel.
            webView.evaluateJavascript("window.__REDVERN_ANDROID__=true;\n" + mods, null);
        }
    }

    private void injectMobileMode() {
        if (webView != null && mobileMode != null) {
            webView.evaluateJavascript(mobileMode, null);
        }
    }

    private void goBack() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){return !!(window.__redvernBack && window.__redvernBack());})()",
                value -> {
                    if ("true".equals(value)) return;
                    if (webView != null && webView.canGoBack()) {
                        webView.goBack();
                    } else {
                        finish();
                    }
                });
    }

    private void syncBack() {
        if (back == null || webView == null) return;
        back.setVisibility(webView.canGoBack() ? View.VISIBLE : View.GONE);
    }

    @Nullable
    private String readAsset(String name) {
        try (InputStream input = getAssets().open(name);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = input.read(buffer)) != -1) {
                output.write(buffer, 0, read);
            }
            return output.toString("UTF-8");
        } catch (IOException e) {
            return null;
        }
    }

    private void showMenu(View anchor) {
        PopupMenu popup = new PopupMenu(this, anchor);
        popup.getMenuInflater().inflate(R.menu.main, popup.getMenu());
        popup.setOnMenuItemClickListener(item -> {
            int id = item.getItemId();
            if (id == R.id.action_home) {
                loadHome();
                return true;
            }
            if (id == R.id.action_share) {
                sharePage();
                return true;
            }
            if (id == R.id.action_open) {
                openExternal(Uri.parse(currentUrl()));
                return true;
            }
            if (id == R.id.action_copy) {
                copyLink();
                return true;
            }
            if (id == R.id.action_about) {
                startActivity(new Intent(this, AboutActivity.class));
                return true;
            }
            return false;
        });
        popup.show();
    }

    private void sharePage() {
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("text/plain");
        intent.putExtra(Intent.EXTRA_TEXT, currentUrl());
        startActivity(Intent.createChooser(intent, getString(R.string.share_chooser)));
    }

    private void copyLink() {
        ClipboardManager manager = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        if (manager == null) return;
        manager.setPrimaryClip(ClipData.newPlainText(getString(R.string.clip_label), currentUrl()));
        Toast.makeText(this, R.string.link_copied, Toast.LENGTH_SHORT).show();
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.external_no_app, Toast.LENGTH_LONG).show();
        }
    }

    private String currentUrl() {
        String url = webView != null ? webView.getUrl() : null;
        return url == null || url.equals("about:blank") ? HOME_URL : url;
    }

    private boolean handleUri(@Nullable Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (scheme.equals("http") || scheme.equals("https") || scheme.equals("about")
                || scheme.equals("data") || scheme.equals("blob")) {
            return false;
        }
        openExternal(uri);
        return true;
    }

    // A popup is only a bridge to the main WebView. Take its first real URL, keep
    // about:blank inside the hidden probe, and ignore subframe requests. Unknown
    // schemes go to the system instead of into the app's page.
    private boolean forwardPopup(WebView popup, Uri uri, boolean mainFrame) {
        if (popup != popupWebView || !mainFrame) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (scheme.isEmpty() || scheme.equals("about")) return false;
        if (scheme.equals("http") || scheme.equals("https") || scheme.equals("data") || scheme.equals("blob")) {
            if (webView != null) webView.loadUrl(uri.toString());
        } else {
            openExternal(uri);
        }
        closePopup(popup);
        return true;
    }

    private void closePopup(WebView popup) {
        if (popupWebView != popup) return;
        popupWebView = null;
        popup.removeCallbacks(closeIdlePopup);
        popup.post(popup::destroy);
    }

    private void addMissingPermission(List<String> missing, String permission) {
        if (ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED
                && !missing.contains(permission)) {
            missing.add(permission);
        }
    }

    private boolean isOnline() {
        ConnectivityManager manager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (manager == null) return true;
        Network network = manager.getActiveNetwork();
        if (network == null) return false;
        NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);
        return capabilities != null && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQUEST_FILE || fileCallback == null) return;
        Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
        fileCallback.onReceiveValue(results);
        fileCallback = null;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQUEST_MEDIA || pendingPermission == null) return;
        boolean granted = true;
        for (int result : grantResults) {
            if (result != PackageManager.PERMISSION_GRANTED) {
                granted = false;
                break;
            }
        }
        if (granted) {
            pendingPermission.grant(pendingPermission.getResources());
        } else {
            pendingPermission.deny();
        }
        pendingPermission = null;
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        WebView popup = popupWebView;
        if (popup != null) {
            popupWebView = null;
            popup.removeCallbacks(closeIdlePopup);
            popup.destroy();
        }
        if (webView != null) {
            webView.stopLoading();
            webView.setWebChromeClient(null);
            webView.setWebViewClient(null);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private class RedvernClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleUri(request.getUrl());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleUri(Uri.parse(url));
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            loadFailed = false;
            progressBar.setVisibility(View.VISIBLE);
            progressBar.setProgress(0);
            offlineBanner.setVisibility(View.GONE);
            syncBack();
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            progressBar.setVisibility(View.GONE);
            if (loadFailed) return;
            loadedOnce = true;
            errorView.setVisibility(View.GONE);
            offlineBanner.setVisibility(View.GONE);
            syncBack();
            injectMods();
            injectMobileMode();
        }

        @Override
        public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
            syncBack();
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            loadFailed = true;
            progressBar.setVisibility(View.GONE);
            String description = error.getDescription() != null ? error.getDescription().toString() : "";
            String message;
            if (!isOnline()) {
                message = getString(R.string.error_no_internet);
            } else if (description.trim().isEmpty()) {
                message = getString(R.string.error_generic);
            } else {
                message = description;
            }
            if (loadedOnce) {
                offlineMessage.setText(message);
                offlineBanner.setVisibility(View.VISIBLE);
                errorView.setVisibility(View.GONE);
            } else {
                errorMessage.setText(message);
                errorView.setVisibility(View.VISIBLE);
                offlineBanner.setVisibility(View.GONE);
            }
        }
    }

    private class RedvernChromeClient extends WebChromeClient {
        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            if (newProgress >= 100) {
                progressBar.setVisibility(View.GONE);
            } else {
                progressBar.setVisibility(View.VISIBLE);
                progressBar.setProgress(newProgress);
            }
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            try {
                startActivityForResult(params.createIntent(), REQUEST_FILE);
                return true;
            } catch (Exception e) {
                fileCallback = null;
                Toast.makeText(MainActivity.this, R.string.file_picker_error, Toast.LENGTH_LONG).show();
                return false;
            }
        }

        @Override
        public void onPermissionRequest(PermissionRequest request) {
            String[] resources = request.getResources();
            List<String> missing = new ArrayList<>();
            for (String resource : resources) {
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                    addMissingPermission(missing, Manifest.permission.RECORD_AUDIO);
                } else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
                    addMissingPermission(missing, Manifest.permission.CAMERA);
                } else {
                    request.deny();
                    return;
                }
            }
            if (missing.isEmpty()) {
                request.grant(resources);
                return;
            }
            if (pendingPermission != null) pendingPermission.deny();
            pendingPermission = request;
            ActivityCompat.requestPermissions(
                    MainActivity.this,
                    missing.toArray(new String[0]),
                    REQUEST_MEDIA);
        }

        @Override
        public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
            if (resultMsg == null) return false;
            if (popupWebView != null) closePopup(popupWebView);
            WebView popup = new WebView(MainActivity.this);
            popupWebView = popup;
            popup.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView popupView, WebResourceRequest request) {
                    return forwardPopup(popupView, request.getUrl(), request.isForMainFrame());
                }

                @SuppressWarnings("deprecation")
                @Override
                public boolean shouldOverrideUrlLoading(WebView popupView, String url) {
                    return forwardPopup(popupView, Uri.parse(url), true);
                }

                @Override
                public void onPageStarted(WebView popupView, String url, Bitmap favicon) {
                    forwardPopup(popupView, Uri.parse(url), true);
                }
            });
            // A blank or script-only popup may never navigate. Close it after a
            // short wait instead of keeping an invisible WebView forever.
            popup.postDelayed(closeIdlePopup, 15000);
            WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
            transport.setWebView(popup);
            resultMsg.sendToTarget();
            return true;
        }
    }
}
