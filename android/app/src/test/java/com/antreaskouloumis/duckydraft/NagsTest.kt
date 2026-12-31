package com.antreaskouloumis.duckydraft

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.ZoneId
import java.time.ZonedDateTime

class NagsTest {
    private fun at(day: Int, hour: Int, minute: Int = 0) = ZonedDateTime.of(2026, 12, day, hour, minute, 0, 0, ZoneId.of("Europe/Berlin"))

    @Test fun aDayWithoutAnIdeaIsAskedThreeTimes() {
        assertEquals(at(10, 12), Nags.next(at(10, 8), "2026-12-09"))
        assertEquals(at(10, 16), Nags.next(at(10, 12), "2026-12-09"))
        assertEquals(at(10, 20), Nags.next(at(10, 19, 59), "2026-12-09"))
        assertEquals(at(11, 12), Nags.next(at(10, 20), "2026-12-09"))
    }

    @Test fun anIdeaBuysPeaceUntilTomorrow() {
        assertEquals(at(11, 12), Nags.next(at(10, 8), "2026-12-10"))
        assertNull(Nags.words(at(10, 16), "2026-12-10"))
    }

    @Test fun itGetsNeedier() {
        assertEquals(listOf("Any ideas?", "Any ideas now?", "It is fine. I will ask the toaster."), listOf(12, 16, 20).map { Nags.words(at(10, it), "2026-12-09") })
    }
}
