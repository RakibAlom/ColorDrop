# Preserve Capacitor 9 Core, Plugins, AdMob Next-Gen SDK, SafeArea, SplashScreen & ColorDrop WebView Bridges
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.rakibalom.colordrop.** { *; }
-keepclassmembers class com.rakibalom.colordrop.** { *; }
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class com.google.android.libraries.ads.mobile.sdk.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-keep class io.github.webview_native_ui.** { *; }
-keep class androidx.core.splashscreen.** { *; }
