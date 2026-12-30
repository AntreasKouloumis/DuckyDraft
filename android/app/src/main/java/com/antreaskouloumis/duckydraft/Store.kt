package com.antreaskouloumis.duckydraft

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** What the user switched on, and the last brief from the page. The notes themselves stay in the page's own storage. */
object Store {
    private fun prefs(c: Context) = c.getSharedPreferences("shell", Context.MODE_PRIVATE)
    fun brief(c: Context): Brief? = prefs(c).getString("brief", null)?.let { runCatching { Brief.read(it) }.getOrNull() }
    fun setBrief(c: Context, brief: String) = prefs(c).edit().putString("brief", brief).apply()
    fun has(c: Context, key: String) = prefs(c).getBoolean(key, false)
    fun set(c: Context, key: String, on: Boolean) = prefs(c).edit().putBoolean(key, on).apply()

    /** How many of the app's own screens are in view. The bubble stays away meanwhile. */
    var screens = 0
}

/** Brings the bubble back after a restart or an update. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) BubbleService.start(context)
    }
}
