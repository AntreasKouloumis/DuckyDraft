package com.antreaskouloumis.duckydraft

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class BriefTest {
    private val brief = Brief.read("""[{"words":"3/8","until":1000,"span":800,"fire":true},{"words":"4x","until":2000,"span":1000,"fire":false}]""")

    @Test fun theFireComesFirst() {
        assertEquals("3/8", brief.phase(400)?.words)
        assertEquals(0.75f, brief.phase(400)!!.left(400), 0.001f)
    }

    @Test fun theHeatFollowsUntilTheBathIsCold() {
        assertEquals("4x", brief.phase(1000)?.words)
        assertEquals(0.5f, brief.phase(1500)!!.left(1500), 0.001f)
        assertNull(brief.phase(2000))
    }

    @Test fun anEmptyBriefShowsNothing() = assertNull(Brief.read("[]").phase(0))
}
