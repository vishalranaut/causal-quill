# Collaboration · decision 1

## Goal

Preserve cursor positions through offline merges for Editor developers.

## Decision

Replicas retain immutable insertions keyed by a Lamport counter and replica ID. Siblings sort newest first. Deletes become tombstones even when they arrive before insertion. Cursor anchors resolve to visible offsets by walking descendants in deterministic order.

## Constraints

Use unique replica IDs. Anchors count Unicode code points. Metadata grows with edit history and unresolved parents remain invisible until supplied. Input represents trusted replica events.

## Verification

The [test suite](../engine.test.mjs) exercises the public interface. The initial local check took 1356 ms including setup and compilation where applicable. This measures the verification command on one Linux workspace. It does not estimate production throughput.
