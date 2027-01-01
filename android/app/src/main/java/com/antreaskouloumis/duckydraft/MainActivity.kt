package com.antreaskouloumis.duckydraft

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityOptions
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Outline
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewOutlineProvider
import android.view.WindowInsets
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.Toast
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning

/** Shows the page packed in the APK. */
open class MainActivity : Activity() {
    /** A sheet over another app instead of a full screen. */
    protected open val floating = false
    private lateinit var web: WebView
    private var askedOverlay = false

    /** The sheet just came up, so the keyboard follows as soon as its window can take it. */
    private var fresh = false

    // Scripts wait here until the page says it is ready
    private var loaded = false
    private val waiting = mutableListOf<String>()

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        web = page()
        val frame = Frame()
        frame.addView(web, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT, Gravity.BOTTOM))
        if (floating) {
            frame.setOnClickListener { finish() }
            web.clipToOutline = true
            web.outlineProvider = object : ViewOutlineProvider() {
                override fun getOutline(view: View, outline: Outline) =
                    outline.setRoundRect(0, 0, view.width, view.height + dp(24), dp(24).toFloat())
            }
        } else frame.setBackgroundColor(getColor(R.color.deep))
        keepClearOfBars(frame)
        setContentView(frame)
        screens += this
        if (floating) window.setDimAmount(0.6f)
        if (state == null) firstQuestions()
        if (state == null && !floating) opened(intent)
    }

    override fun onStart() {
        super.onStart()
        Store.screens++
        Link.hold(this, this)
        fresh = floating
        Nags.clear(this)
        Nags.schedule(this)
        BubbleService.refresh()
        web.resumeTimers()
        web.onResume()
    }

    override fun onResume() {
        super.onResume()
        if (askedOverlay) {
            askedOverlay = false
            if (Settings.canDrawOverlays(this)) turnBubble(true)
        } else BubbleService.start(this)
    }

    override fun onWindowFocusChanged(focused: Boolean) {
        super.onWindowFocusChanged(focused)
        if (focused && fresh) { fresh = false; run("DuckyDraft.type()") }
    }

    override fun onStop() {
        web.onPause()
        Store.screens--
        Link.release(this)
        BubbleService.refresh()
        super.onStop()
    }

    /** A closed sheet waits behind the other apps with its page ready, so the next tap on the bubble shows it at once. */
    override fun finish() {
        if (!floating || !moveTaskToBack(true)) super.finish()
    }

    override fun onDestroy() {
        screens -= this
        web.destroy()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("!!(window.DuckyDraft && DuckyDraft.back())") {
            if (it != "true") if (floating) finish() else moveTaskToBack(true)
        }
    }

    // ---------- the page ----------

    /** A sheet covers most of the screen, or all that the keyboard leaves. */
    @SuppressLint("ViewConstructor") // only made in code
    private inner class Frame : FrameLayout(this) {
        override fun onMeasure(wide: Int, high: Int) {
            val room = MeasureSpec.getSize(high) - paddingTop - paddingBottom
            web.layoutParams.height = if (floating) minOf(room, (resources.displayMetrics.heightPixels * 0.86).toInt()) else room
            super.onMeasure(wide, high)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun page() = WebView(this).apply {
        setBackgroundColor(getColor(R.color.deep))
        isVerticalScrollBarEnabled = false
        overScrollMode = View.OVER_SCROLL_NEVER
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        webViewClient = Web()
        addJavascriptInterface(Screen(), "DuckyDraftApp")
        loadUrl(Link.HOME + "index.html")
    }

    private fun run(script: String) {
        if (loaded) web.evaluateJavascript(script, null) else waiting += script
    }

    /** The only address it opens is the author's website, in the browser. */
    private inner class Web : Files(applicationContext) {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (request.url.host == "www.antreaskouloumis.com") runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
            return true
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean { recreate(); return true }
    }

    /** What only a page with a screen can ask. */
    private inner class Screen : Bridge(applicationContext) {
        private val app = applicationContext

        @JavascriptInterface
        fun ready() = runOnUiThread {
            loaded = true
            waiting.forEach { web.evaluateJavascript(it, null) }
            waiting.clear()
        }

        @JavascriptInterface
        fun setBubble(on: Boolean) = runOnUiThread { turnBubble(on) }

        @JavascriptInterface
        fun nags() = Store.has(app, "nags", true) && noticesAllowed()

        @JavascriptInterface
        fun setNags(on: Boolean) = runOnUiThread {
            Store.set(app, "nags", on)
            Nags.schedule(app)
            if (on && !noticesAllowed()) askNotices()
        }

        @JavascriptInterface
        fun scan() = runOnUiThread { scanCode() }

        @JavascriptInterface
        fun forget() = runOnUiThread { unpair() }

        /** False when the text is too long for Android's clipboard. */
        @JavascriptInterface
        fun copy(text: String) = runCatching { app.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("DuckyDraft", text)) }.isSuccess

        /** Brings up the keyboard for the field the page is in, a moment after the page moved there. */
        @JavascriptInterface
        fun keys() = runOnUiThread {
            web.requestFocus()
            web.postDelayed({ getSystemService(InputMethodManager::class.java).showSoftInput(web, 0) }, 120)
        }
    }

    // ---------- the PC ----------

    private fun scanCode() {
        val options = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
        GmsBarcodeScanning.getClient(this, options).startScan()
            .addOnSuccessListener { Link.pair(this, it.rawValue.orEmpty()) }
            .addOnFailureListener { Toast.makeText(this, getString(R.string.scan_failed, it.message), Toast.LENGTH_LONG).show() }
    }

    private fun unpair() {
        AlertDialog.Builder(this).setMessage(R.string.unpair_ask)
            .setPositiveButton(R.string.unpair) { _, _ -> Link.forget(this) }
            .setNegativeButton(R.string.cancel, null).show()
    }

    /** A code read by another app: ask first, because any page could open such a link. */
    private fun opened(intent: Intent?) {
        val code = intent?.dataString?.takeIf { it.startsWith("duckydraft://") } ?: return
        AlertDialog.Builder(this).setMessage(R.string.pair_ask)
            .setPositiveButton(R.string.pair) { _, _ -> Link.pair(this, code) }
            .setNegativeButton(R.string.not_now, null).show()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        opened(intent)
    }

    // ---------- the duck's questions and the bubble ----------

    private fun noticesAllowed() = Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun askNotices() {
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), NOTICES)
    }

    override fun onRequestPermissionsResult(code: Int, names: Array<String>, results: IntArray) {
        run("DuckyDraft.dress()")
        // The running bubble's notification appears only when it is posted again
        if (noticesAllowed()) BubbleService.start(this)
        if (!Store.has(this, asked())) offerBubble()
        else if (!noticesAllowed()) Toast.makeText(this, R.string.nags_blocked, Toast.LENGTH_LONG).show()
    }

    /** Answered on this phone. The time of the install is part of the name, because a backup brings back the answer from before a reinstall. */
    private fun asked() = "asked" + packageManager.getPackageInfo(packageName, 0).firstInstallTime

    /** Once after every install, on the first screen, also when the hub opened it: the notifications, then the bubble. */
    private fun firstQuestions() {
        if (Store.has(this, asked())) return
        // An update of an app that has its bubble already
        if (Store.has(this, "bubble") && (Settings.canDrawOverlays(this) || Door.covered(this))) return Store.set(this, asked(), true)
        if (noticesAllowed()) offerBubble() else askNotices()
    }

    private fun offerBubble() {
        AlertDialog.Builder(this).setMessage(R.string.bubble_offer).setCancelable(false)
            .setPositiveButton(R.string.turn_on) { _, _ -> Store.set(this, asked(), true); turnBubble(true) }
            .setNegativeButton(R.string.not_now) { _, _ -> Store.set(this, asked(), true); turnBubble(false) }.show()
    }

    private fun turnBubble(on: Boolean) {
        Store.set(this, "bubble", on)
        if (!on) stopService(Intent(this, BubbleService::class.java))
        else if (Door.covered(this)) { BubbleService.start(this); Toast.makeText(this, R.string.in_hub, Toast.LENGTH_LONG).show() }
        else if (Settings.canDrawOverlays(this)) BubbleService.start(this)
        else {
            askedOverlay = true
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        }
    }

    // ---------- small helpers ----------

    @Suppress("DEPRECATION") // Android 15 does this by itself, the versions before it still need the calls
    private fun keepClearOfBars(frame: View) {
        if (Build.VERSION.SDK_INT < 30) return
        window.setDecorFitsSystemWindows(false)
        window.navigationBarColor = Color.TRANSPARENT
        window.isNavigationBarContrastEnforced = false
        frame.setOnApplyWindowInsetsListener { v, insets ->
            val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom
            v.setPadding(bars.left, bars.top, bars.right, keyboard)
            // The bath runs on behind the navigation bar. The page only keeps its field above it.
            run("DuckyDraft.bar(${if (keyboard > 0) 0 else (bars.bottom / resources.displayMetrics.density).toInt()})")
            WindowInsets.CONSUMED
        }
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    companion object {
        private const val NOTICES = 7
        private val screens = mutableSetOf<MainActivity>()

        /** The link changed, so the settings' words do too. */
        fun redrawAll() = screens.forEach { it.run("DuckyDraft.dress()") }

        /** Nobody looks, so the clocks of all pages stop until a screen or the link needs them. */
        fun restAll() { if (Store.screens == 0) screens.firstOrNull()?.web?.pauseTimers() }
    }
}

/** The same page in a sheet over the app you are in. A tap above it, or Back, closes it. */
class PanelActivity : MainActivity() {
    override val floating = true

    companion object {
        fun intent(context: Context): Intent = Intent(context, PanelActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        /** The quick slide up from the bubble. */
        fun motion(context: Context): Bundle? = ActivityOptions.makeCustomAnimation(context, R.anim.panel_in, 0).toBundle()
    }
}
