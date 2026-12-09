import unittest

from services import bulk_sync


class BulkSync(unittest.IsolatedAsyncioTestCase):
    async def test_syncs_everything_one_at_a_time_and_counts_failures(self):
        order = []

        async def plan(i):
            order.append(("plan", i))

        async def book(i):
            order.append(("book", i))

        async def failed(kind, i):
            return "boom" if i == "b2" else None

        await bulk_sync.run(["p1"], ["b1", "b2", "b3"], plan, book, failed)
        self.assertEqual(order, [("plan", "p1"), ("book", "b1"), ("book", "b2"), ("book", "b3")])
        s = bulk_sync.state
        self.assertEqual((s["total"], s["done"], s["failed"]), (4, 4, 1))
        self.assertEqual(s["last_error"], "boom")
        self.assertFalse(s["running"])
        self.assertIsNotNone(s["finished_at"])

    async def test_one_crash_does_not_stop_the_rest(self):
        async def plan(i):
            raise RuntimeError("down")

        async def book(i):
            pass

        async def failed(kind, i):
            return None

        await bulk_sync.run(["p1"], ["b1"], plan, book, failed)
        self.assertEqual((bulk_sync.state["done"], bulk_sync.state["failed"]), (2, 1))

    async def test_second_run_while_running_is_ignored(self):
        import asyncio
        gate = asyncio.Event()
        calls = []

        async def plan(i):
            calls.append(i)
            await gate.wait()

        async def noop(*a):
            return None

        first = asyncio.create_task(bulk_sync.run(["p1"], [], plan, noop, noop))
        await asyncio.sleep(0.05)
        self.assertTrue(bulk_sync.is_running())
        await bulk_sync.run(["p2"], [], plan, noop, noop)  # ignored
        gate.set()
        await first
        self.assertEqual(calls, ["p1"])


if __name__ == "__main__":
    unittest.main()
