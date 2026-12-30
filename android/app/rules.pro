# Google's code scanner finds its parts by name; without their constructors, tapping Pair with PC crashes
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
