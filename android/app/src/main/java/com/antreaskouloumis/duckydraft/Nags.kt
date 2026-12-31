package com.antreaskouloumis.duckydraft

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime

/** The duck asks for ideas, three times on a day without one and never more. */
object Nags {
    private const val NAG_ID = 3
    private const val NAGS = "nags"

    /** The hours, and what it says. The same three lines stand in words.js. */
    val LINES = listOf(12 to "Any ideas?", 16 to "Any ideas now?", 20 to "It is fine. I will ask the toaster.")

    /** The next time to ask. [idea] is the day of the last idea, such as "2026-12-31", and that day is left in peace. */
    fun next(now: ZonedDateTime, idea: String): ZonedDateTime? {
        val today = now.toLocalDate()
        return listOf(today, today.plusDays(1)).filter { it.toString() != idea }.flatMap { day -> LINES.map { day.atTime(it.first, 0).atZone(now.zone) } }.firstOrNull { it.isAfter(now) }
    }

    /** What to say at the time that was set, or null when the day has its idea by now. */
    fun words(at: ZonedDateTime, idea: String) = if (at.toLocalDate().toString() == idea) null else LINES.firstOrNull { it.first == at.hour }?.second

    /** Sets the alarm for the next line, replacing the one before. Called after every change. Without a single idea the duck does not know you yet, and stays quiet. */
    fun schedule(c: Context) {
        val alarms = c.getSystemService(AlarmManager::class.java)
        val intent = PendingIntent.getBroadcast(c, 0, Intent(c, NagReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val idea = Store.idea(c)
        val at = if (Store.has(c, "nags", true) && idea != "") next(ZonedDateTime.now(), idea)?.toInstant()?.toEpochMilli() else null
        Store.setTime(c, "nagAt", at ?: 0L)
        if (at == null) alarms.cancel(intent) else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
    }

    /** Shows the line that was set for [at], once, and sets the next one. */
    fun tell(c: Context, at: Long) {
        if (!Store.has(c, "nags", true) || at == 0L || at == Store.time(c, "nagTold")) return
        Store.setTime(c, "nagTold", at)
        schedule(c)
        // With the bath on screen the duck says it there. After two hours it is too late.
        if (Store.screens > 0 || System.currentTimeMillis() - at > 2 * 3_600_000L) return
        val line = words(Instant.ofEpochMilli(at).atZone(ZoneId.systemDefault()), Store.idea(c)) ?: return
        val manager = c.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(NotificationChannel(NAGS, c.getString(R.string.channel_nags), NotificationManager.IMPORTANCE_DEFAULT))
        val open = PendingIntent.getActivity(c, 2, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        // Without the permission Android drops it
        manager.notify(NAG_ID, Notification.Builder(c, NAGS).setSmallIcon(R.drawable.ic_notice).setColor(c.getColor(R.color.duck)).setContentTitle(line).setContentIntent(open).setAutoCancel(true).build())
    }

    fun clear(c: Context) = c.getSystemService(NotificationManager::class.java).cancel(NAG_ID)
}

class NagReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val due = Store.time(context, "nagAt")
        if (Link.get(context) == "") return Nags.tell(context, due)
        // The PC may know better: a moment to fetch what was jotted there
        val pending = goAsync()
        val main = Handler(Looper.getMainLooper())
        val until = System.currentTimeMillis() + 7000
        Link.hold(context, this)
        main.post(object : Runnable {
            override fun run() {
                if (!Link.on && System.currentTimeMillis() < until) { main.postDelayed(this, 200); return }
                Nags.tell(context, due)
                Link.release(this@NagReceiver)
                pending.finish()
            }
        })
    }
}
