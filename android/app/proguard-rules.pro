# Preserve Capacitor & ColorDrop WebView JavascriptInterface methods in Release AAB/APK
-keepattributes *Annotation*,JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.rakibalom.colordrop.** { *; }
-keepclassmembers class com.rakibalom.colordrop.** { *; }
