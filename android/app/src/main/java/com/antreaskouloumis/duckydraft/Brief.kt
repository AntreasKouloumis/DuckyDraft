package com.antreaskouloumis.duckydraft

import org.json.JSONArray

/** What the page left behind for the bubble: the ideas of 8 in 8 while its fire burns, then what the next note pays. */
class Brief(private val phases: List<Phase>) {
    class Phase(val words: String, val until: Long, private val span: Long, val fire: Boolean) {
        /** How much of its time is left, from 1 down to 0. */
        fun left(now: Long) = ((until - now).toFloat() / span).coerceIn(0f, 1f)
    }

    /** The one to show now, or null when the bath is cold. */
    fun phase(now: Long) = phases.firstOrNull { it.until > now }

    companion object {
        fun read(text: String): Brief {
            val list = JSONArray(text)
            return Brief(List(list.length()) { i -> list.getJSONObject(i).run { Phase(getString("words"), getLong("until"), getLong("span"), getBoolean("fire")) } })
        }
    }
}
