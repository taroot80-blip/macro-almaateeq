# R8: تشويش أسماء الأصناف والدوال وتقليص ما لا يُستعمل.
-repackageclasses ''
-allowaccessmodification
-renamesourcefileattribute x
-keepattributes SourceFile,LineNumberTable

# جسر الواجهة: تبقى أسماء الدوال كما هي لتناديها الصفحة (M.save, M.brk ...)
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keepattributes JavascriptInterface
