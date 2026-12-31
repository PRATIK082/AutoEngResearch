# Problem Pattern Template

<!-- templates/problem-pattern-template.md - one record per known problem. -->

# Problem Pattern: <Short title>

## Problem ID

PP-<DOMAIN>-NNN

## Domain

<Domain> / <Subdomain or function>, e.g. Body / Door Control

## Symptoms

Observable symptoms: customer complaints, DTCs, measurement findings, test failures.

## Context

When it occurs: vehicle state, software version, network state, environmental conditions.

## Root Cause

The technical root cause (timing, signal integrity, configuration, integration, process).

## Detection

How to reproduce and detect it: current-draw measurement, wake-up counter, oscilloscope capture, log analysis, diagnostic service, HIL test.

## Solution

The fix, with concrete change (configuration, plausibility check, debounce, architecture, process).

## Verification

Tests that prove the fix and guard against regression (duration, cycle count, coverage).

## Prevention

Requirement, design rule, review checklist item, or regression scenario to prevent recurrence.

## Affected Versions

Software/hardware versions where the pattern was observed and the version where it was fixed.
