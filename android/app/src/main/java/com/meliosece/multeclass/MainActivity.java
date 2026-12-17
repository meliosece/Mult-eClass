package com.meliosece.multeclass;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private boolean immersiveFullscreen = false;
    private int barBackgroundColor = Color.parseColor("#07060d");
    private boolean lightSystemBars = false;
    private boolean keepScreenAwake = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DisplayModePlugin.class);
        super.onCreate(savedInstanceState);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            // Strictly offline personal-use WebView hardening
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setGeolocationEnabled(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }

        applyDisplayMode();
    }

    public void setDisplayMode(boolean fullscreen, int backgroundColor, boolean isLight) {
        this.immersiveFullscreen = fullscreen;
        this.barBackgroundColor = backgroundColor;
        this.lightSystemBars = isLight;
        applyDisplayMode();
    }

    public void setKeepScreenAwake(boolean enabled) {
        this.keepScreenAwake = enabled;
        applyKeepScreenAwake();
    }

    private void applyKeepScreenAwake() {
        Window window = getWindow();
        if (window == null) return;
        if (keepScreenAwake) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }

    @SuppressWarnings("deprecation")
    private void applyDisplayMode() {
        Window window = getWindow();
        if (window == null) return;
        View decorView = window.getDecorView();
        decorView.setBackgroundColor(barBackgroundColor);

        // Toggle edge-to-edge fitting
        WindowCompat.setDecorFitsSystemWindows(window, !immersiveFullscreen);

        // Allow rendering into camera notch / display cutout edges when full-screen landscape is enabled
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            if (immersiveFullscreen) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
                } else {
                    lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                }
            } else {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
            }
            window.setAttributes(lp);
        }

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);

        if (immersiveFullscreen) {
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            if (controller != null) {
                controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
                controller.hide(WindowInsetsCompat.Type.systemBars());
            }
        } else {
            window.clearFlags(
                WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS |
                WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(barBackgroundColor);
            window.setNavigationBarColor(barBackgroundColor);
            if (controller != null) {
                controller.show(WindowInsetsCompat.Type.systemBars());
                controller.setAppearanceLightStatusBars(lightSystemBars);
                controller.setAppearanceLightNavigationBars(lightSystemBars);
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && immersiveFullscreen) {
            applyDisplayMode();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applyKeepScreenAwake();
        if (immersiveFullscreen) {
            applyDisplayMode();
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (immersiveFullscreen) {
            applyDisplayMode();
        }
    }
}
