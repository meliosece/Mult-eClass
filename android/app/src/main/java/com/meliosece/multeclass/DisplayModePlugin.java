package com.meliosece.multeclass;

import android.app.Activity;
import android.graphics.Color;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native Android DisplayMode Capacitor plugin.
 * Controls edge-to-edge immersive fullscreen and display cutout extension so
 * landscape mode can use 100% of the physical screen without unused side bars.
 */
@CapacitorPlugin(name = "DisplayMode")
public class DisplayModePlugin extends Plugin {

    @PluginMethod
    public void setFullscreen(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        String bgHex = call.getString("backgroundColor", "#07060d");
        boolean isLight = Boolean.TRUE.equals(call.getBoolean("isLight", false));

        int parsedColor;
        try {
            parsedColor = Color.parseColor(bgHex != null ? bgHex : "#07060d");
        } catch (IllegalArgumentException ignored) {
            parsedColor = Color.parseColor("#07060d");
        }

        final int colorInt = parsedColor;
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        activity.runOnUiThread(() -> {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).setDisplayMode(enabled, colorInt, isLight);
            }
            call.resolve();
        });
    }
}
