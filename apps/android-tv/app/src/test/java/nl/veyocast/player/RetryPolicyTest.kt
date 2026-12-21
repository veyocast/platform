package nl.veyocast.player

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RetryPolicyTest {
    @Test
    fun `lost renderer times out once and a stale callback cannot acknowledge a new renderer`() {
        val probe = RendererProbe()
        val first = requireNotNull(probe.begin(0))
        assertFalse(probe.expired(19_999))
        assertTrue(probe.expired(20_000))
        probe.reset()
        assertFalse(probe.expired(90_000))
        val next = requireNotNull(probe.begin(90_000))
        probe.acknowledge(first)
        assertTrue(probe.expired(110_000))
        probe.acknowledge(next)
        assertFalse(probe.expired(130_000))
    }

    @Test
    fun `retry delay backs off and remains bounded`() {
        val policy = RetryPolicy(baseDelayMs = 1_000, maximumDelayMs = 30_000)

        assertEquals(listOf(1_000L, 2_000L, 4_000L, 8_000L, 16_000L, 30_000L, 30_000L),
            List(7) { policy.nextDelayMs() })

        policy.reset()
        assertEquals(1_000L, policy.nextDelayMs())
    }

    @Test
    fun `renderer recovery stops after repeated crashes inside window`() {
        var now = 1_000L
        val guard = CrashLoopGuard(clock = { now }, windowMs = 60_000, maximumRecoveries = 3)

        assertTrue(guard.allowRecovery())
        assertTrue(guard.allowRecovery())
        assertTrue(guard.allowRecovery())
        assertFalse(guard.allowRecovery())

        assertEquals(60_001L, guard.delayUntilRecovery())
        now += 60_001
        assertTrue(guard.allowRecovery())
    }
}
