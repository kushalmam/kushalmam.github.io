import { describe, expect, it } from "vitest";
import { portfolioProjects } from "../portfolioProjects";
import {
  beatForHash,
  createTimeline,
  createScrollMap,
  projectSlice,
  snapBeatForStory,
} from "../timeline";

describe("portfolio timeline & project set", () => {
  it("lists the four active projects including Papaya without MarketMind", () => {
    expect(portfolioProjects.map((project) => project.name)).toEqual([
      "Rekindle",
      "AutoCPT",
      "NBAnomaly",
      "Papaya",
    ]);
    expect(portfolioProjects.some((project) => /marketmind/i.test(project.name))).toBe(false);
  });

  it("scales timeline bounds for four projects and orders navigation beats monotonically", () => {
    const timeline = createTimeline(portfolioProjects.length);
    expect(timeline).toEqual({
      projectStart: 4.5,
      projectLength: 2.1,
      contactStart: 12.65,
      end: 15.3,
    });

    const top = beatForHash("#top", timeline)!;
    const about = beatForHash("#about", timeline)!;
    const work = beatForHash("#work", timeline)!;
    const contact = beatForHash("#contact", timeline)!;

    expect(top).toBe(0);
    expect(top).toBeLessThan(about);
    expect(about).toBeLessThan(work);
    expect(work).toBeLessThan(contact);
    expect(contact).toBeLessThan(timeline.end);
    expect(beatForHash("#unknown", timeline)).toBeNull();
  });

  it("clamps project indices cleanly across the four-project work segment", () => {
    const timeline = createTimeline(portfolioProjects.length);
    expect(projectSlice(4.1, timeline, 4).index).toBe(0);
    expect(projectSlice(5.0, timeline, 4).index).toBe(0);
    expect(projectSlice(7.0, timeline, 4).index).toBe(1);
    expect(projectSlice(9.0, timeline, 4).index).toBe(2);
    expect(projectSlice(11.2, timeline, 4).index).toBe(3);
    expect(projectSlice(14.0, timeline, 4).index).toBe(3);
  });

  it("leaves readable plateaus unsnapped and resolves transition gaps by direction", () => {
    const timeline = createTimeline(portfolioProjects.length);
    // Inside Hero, settled About (crisp photo), Rekindle, AutoCPT, and Contact plateaus -> null
    expect(snapBeatForStory(0.1, timeline, 4, 1)).toBeNull();
    expect(snapBeatForStory(3.0, timeline, 4, 1)).toBeNull();
    expect(snapBeatForStory(5.35, timeline, 4, -1)).toBeNull();
    expect(snapBeatForStory(7.45, timeline, 4, 1)).toBeNull();
    expect(snapBeatForStory(14.1, timeline, 4, 1)).toBeNull();

    expect(snapBeatForStory(0.8, timeline, 4, 1)).toBeNull();
    expect(snapBeatForStory(1.1, timeline, 4, 1)).toBe(2.85);
    expect(snapBeatForStory(2.4, timeline, 4, -1)).toBe(0.8);
    expect(snapBeatForStory(3.7, timeline, 4, 1)).toBe(5.05);
    expect(snapBeatForStory(4.8, timeline, 4, -1)).toBe(3.35);

    // A deliberate scroll continues in its direction even near either edge.
    expect(snapBeatForStory(6.5, timeline, 4, 1)).toBeCloseTo(7.062);
    expect(snapBeatForStory(6.62, timeline, 4, 1)).toBeCloseTo(7.062);
    expect(snapBeatForStory(6.62, timeline, 4, -1)).toBeCloseTo(6.18);
    expect(snapBeatForStory(12.8, timeline, 4, 1)).toBeCloseTo(13.5);
    expect(snapBeatForStory(12.8, timeline, 4, -1)).toBeCloseTo(12.15);
  });
});

it("compresses settled scroll distance and preserves animated spans in both directions", () => {
  const map = createScrollMap(5, [[1, 2], [3, 4]]);
  const length = 5 * map.scale;
  expect((map.fractionAt(3) - map.fractionAt(2)) * length).toBeCloseTo(0.14);
  expect((map.fractionAt(4) - map.fractionAt(3)) * length).toBeCloseTo(1);
  for (const beat of [0, 0.5, 1, 1.7, 2, 2.4, 3, 3.9, 4, 5]) {
    expect(map.storyAt(map.fractionAt(beat))).toBeCloseTo(beat);
  }
});
