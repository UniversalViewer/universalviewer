import { skipSeconds } from "../../src/content-handlers/iiif/modules/iiif-av-component-module/helpers/skip-seconds";

// How far the AV component's fast forward and fast rewind buttons jump, from
// the avCenterPanel's skipSeconds option: a whole number of seconds from 2 to
// 30 (never 1, so the buttons' names never need a singular form). A number
// is rounded to the nearest whole second, then clamped to that range; anything
// else is the fallback given, which is the AV extension config's own
// skipSeconds (AVCenterPanel gives it). The fallback is held to the same range.
// It's 12 here, not UV's 20, so a test can't pass by the helper knowing 20.
const FALLBACK = 12;

describe("skipSeconds", () => {
  it.each([2, 10, 20, 30])("keeps %p seconds", (seconds) => {
    expect(skipSeconds(seconds, FALLBACK)).toBe(seconds);
  });

  it.each([
    [2.5, 3],
    [2.4, 2],
    [29.6, 30],
    [12.5, 13],
  ])("rounds %p to %p seconds", (seconds, rounded) => {
    expect(skipSeconds(seconds, FALLBACK)).toBe(rounded);
  });

  it.each([
    [1, 2],
    [0, 2],
    [-5, 2],
    [1.4, 2],
    [31, 30],
    [45, 30],
    [30.4, 30],
  ])("clamps %p to %p seconds", (seconds, clamped) => {
    expect(skipSeconds(seconds, FALLBACK)).toBe(clamped);
  });

  // Config values are often written in quotes, so a string holding a number
  // counts as that number, read the way Number() reads it.
  it.each([
    ["15", 15],
    [" 15 ", 15],
    ["2.5", 3],
    ["1", 2],
    ["45", 30],
  ])("reads the string %p as %p seconds", (value, seconds) => {
    expect(skipSeconds(value, FALLBACK)).toBe(seconds);
  });

  it.each([
    ["abc"],
    ["15abc"],
    [""],
    ["   "],
    ["Infinity"],
    [undefined],
    [null],
    [NaN],
    [Infinity],
    [-Infinity],
    [true],
    [{}],
  ])("falls back to the fallback given for %p", (value) => {
    expect(skipSeconds(value, FALLBACK)).toBe(FALLBACK);
  });

  it.each([
    [7.5, 8],
    [1, 2],
    [45, 30],
  ])("rounds and clamps the fallback %p to %p seconds", (fallback, seconds) => {
    expect(skipSeconds("abc", fallback)).toBe(seconds);
  });
});
