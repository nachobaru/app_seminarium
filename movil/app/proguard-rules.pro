# Lo que llama la web desde JavaScript (window.SeminariumAndroid) no se puede renombrar ni quitar.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
