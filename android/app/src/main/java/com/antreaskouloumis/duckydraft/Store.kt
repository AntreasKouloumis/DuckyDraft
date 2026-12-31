package com.antreaskouloumis.duckydraft

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** What the user switched on, and the last brief from the page. The notes themselves stay in the page's own storage. */
object Store {
    private fun prefs(c: Context) = c.getSharedPreferences("shell", Context.MODE_PRIVATE)
    fun brief(c: Context): Brief? = prefs(c).getString("brief", null)?.let { runCatching { Brief.read(it) }.getOrNull() }
    fun setBrief(c: Context, brief: String) = prefs(c).edit().putString("brief", brief).apply()
    fun has(c: Context, key: String, default: Boolean = false) = prefs(c).getBoolean(key, default)
    fun set(c: Context, key: String, on: Boolean) = prefs(c).edit().putBoolean(key, on).apply()
    fun time(c: Context, key: String) = prefs(c).getLong(key, 0)
    fun setTime(c: Context, key: String, at: Long) = prefs(c).edit().putLong(key, at).apply()

    /** The day of the last idea, such as "2026-12-31", or nothing yet. */
    fun idea(c: Context): String = prefs(c).getString("idea", "")!!
    fun setIdea(c: Context, day: String) = prefs(c).edit().putString("idea", day).apply()

    /** How many of the app's own screens are in view. The bubble and the duck's questions stay away meanwhile. */
    var screens = 0
}

/** Brings the bubble back after a restart or an update. Alarms are lost then too, and wrong after a change of the clock. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Nags.schedule(context)
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) BubbleService.start(context)
    }
}
