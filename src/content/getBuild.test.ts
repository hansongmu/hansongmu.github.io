import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  getBuildBySlug,
  getAllBuildSlugs,
  getBuildsByRecencyDesc,
  getProjectBuilds,
  getOtherBuilds,
  getSoftwareBuilds,
  getBuildsInHomeOrder,
  lastActivityOf,
  startOf,
  latestPhaseStartOf,
  summaryOf,
} from './getBuild';
import { aiWorks } from './ai';
import { getAiEntries, getPersonalWorks } from './getAiWork';
import { builds } from './builds';
import { techStack } from './techStack';
import { techIcons } from '../components/techIcons';

describe('getBuildBySlug', () => {
  it('returns the build matching the slug', () => {
    const build = getBuildBySlug('ai-platform');
    expect(build?.title).toBe('사내 AI 플랫폼');
  });

  it('returns undefined for an unknown slug', () => {
    expect(getBuildBySlug('does-not-exist')).toBeUndefined();
  });
});

describe('getAllBuildSlugs', () => {
  it('returns every build slug', () => {
    const slugs = getAllBuildSlugs();
    expect(slugs).toContain('expense-management');
    expect(slugs).toContain('oneplace');
    expect(slugs).toContain('name-card');
    expect(slugs).toContain('patent-management');
    expect(slugs).toContain('bi');
    expect(slugs).toContain('ai-platform');
    expect(slugs).toContain('attendance');
    expect(slugs).toContain('payroll');
    expect(slugs).toContain('shared-editor-viewer');
    expect(slugs).toContain('esg-portal');
    expect(slugs).toContain('group-collab');
    expect(slugs).toContain('brity-plus');
    expect(slugs).toHaveLength(23);
  });
});

describe('lastActivityOf', () => {
  it('reads the end of a closed range', () => {
    expect(lastActivityOf('2026. 5 ~ 2026. 7')).toBe(2026 * 12 + 7);
  });

  it('reads a single month', () => {
    expect(lastActivityOf('2026. 8')).toBe(2026 * 12 + 8);
  });

  it('takes the latest month when a period lists several ranges', () => {
    expect(lastActivityOf('2022. 12 ~ 2023. 7, 2026. 7')).toBe(2026 * 12 + 7);
  });

  it('ranks an unfinished project above ones that already ended', () => {
    expect(lastActivityOf('2023. 4 ~ 진행중')).toBeGreaterThan(
      lastActivityOf('2025. 10 ~ 2025. 12'),
    );
  });

  /* '진행중'은 데이터에 적힌 가장 늦은 연월과 같은 급으로 본다.
     이번 달에 끝난 작업이 이번 달에도 하고 있는 작업보다 뒤로 밀리지 않게 하려는 것. */
  it('treats an unfinished project as level with the latest month in the data', () => {
    expect(lastActivityOf('2023. 4 ~ 진행중')).toBe(
      lastActivityOf('2023. 2 ~ 2023. 7, 2026. 12'),
    );
  });
});

describe('startOf', () => {
  it('reads the first month even when later ranges follow', () => {
    expect(startOf('2022. 12 ~ 2023. 7, 2026. 7')).toBe(2022 * 12 + 12);
  });
});

describe('getBuildsByRecencyDesc', () => {
  it('sorts builds by last activity, newest first', () => {
    const last = getBuildsByRecencyDesc().map((b) => lastActivityOf(b.period));
    expect(last).toEqual([...last].sort((a, b) => b - a));
  });

  it('puts a rebuilt project above ones that ended earlier', () => {
    const order = getBuildsByRecencyDesc().map((b) => b.slug);
    /* 특허관리는 재구축 뒤(2026)가 마지막 활동이라 2025년에 끝난 근태 시스템보다 앞선다 */
    expect(order.indexOf('patent-management')).toBeLessThan(order.indexOf('attendance'));
  });

  it('breaks ties by the later phase start', () => {
    const ordered = getBuildsByRecencyDesc();
    for (let i = 1; i < ordered.length; i++) {
      const prev = ordered[i - 1];
      const cur = ordered[i];
      if (lastActivityOf(prev.period) !== lastActivityOf(cur.period)) continue;
      expect(latestPhaseStartOf(prev.period)).toBeGreaterThanOrEqual(
        latestPhaseStartOf(cur.period),
      );
    }
  });

  /* 둘 다 진행 중이면 12월에 시작한 명함첩이, 7월에 다시 시작한 환경안전포털보다 앞에 온다 */
  it('leads with the most recently started work', () => {
    const order = getBuildsByRecencyDesc().map((b) => b.slug);
    expect(order.indexOf('name-card')).toBeLessThan(order.indexOf('esg-portal'));
  });
});

describe('latestPhaseStartOf', () => {
  it('reads the start of the last phase', () => {
    expect(latestPhaseStartOf('2023. 2 ~ 2023. 7, 2026. 8')).toBe(2026 * 12 + 8);
  });

  it('falls back to the only start when there is a single phase', () => {
    expect(latestPhaseStartOf('2023. 4 ~ 진행중')).toBe(2023 * 12 + 4);
  });
});

describe('getProjectBuilds', () => {
  /* AI 플랫폼은 AI 섹션의 대표작이면서 Projects 목록에도 남는다.
     한때 AI 섹션 한 곳에만 두려고 Projects 에서 빼 두었는데,
     그러면 만든 것을 늘어놓는 자리에 구멍이 나서 도로 넣었다. */
  it('keeps the AI platform in the project list', () => {
    expect(getProjectBuilds().map((b) => b.slug)).toContain('ai-platform');
  });
});

describe('getSoftwareBuilds', () => {
  it('lists each program once, outside the project list', () => {
    const software = getSoftwareBuilds().map((b) => b.slug);
    expect(software).toEqual(['zeus-office', 'zeus-design', 'zeus-3d-plm', 'zeus-cad', 'zeus-creo']);
    expect(getProjectBuilds().filter((b) => software.includes(b.slug))).toEqual([]);
  });

  it('keeps every build reachable from the home order', () => {
    expect(getBuildsInHomeOrder().map((b) => b.slug).sort()).toEqual(getAllBuildSlugs().sort());
  });
});

describe('getOtherBuilds', () => {
  it('moves side work out of the project list', () => {
    const projects = getProjectBuilds().map((b) => b.slug);
    const other = getOtherBuilds().map((b) => b.slug);
    expect(other).toEqual(expect.arrayContaining(['brity-plus', 'shared-editor-viewer']));
    expect(projects).not.toContain('brity-plus');
    expect(projects.length + getSoftwareBuilds().length + other.length).toBe(getAllBuildSlugs().length);
  });
});

describe('summaryOf', () => {
  it('takes only the first sentence of the first paragraph', () => {
    const blocks = [{ type: 'paragraph' as const, text: 'A를 만든 시스템입니다.. 둘째 문장입니다.' }];
    expect(summaryOf({ slug: 'x', title: 'x', category: 'x', blocks })).toBe('A를 만든 시스템입니다.');
  });
});

describe('getPersonalWorks', () => {
  it('keeps personal tools out of the AI list', () => {
    expect(getPersonalWorks().map((b) => b.slug)).toEqual(['session-dashboard', 'phone-voice']);
    expect(getAiEntries().some((e) => e.build.personal)).toBe(false);
  });
});

describe('home thumbnails', () => {
  it('exists for every listed build', () => {
    expect([...builds, ...aiWorks].filter((b) => !existsSync(`public/thumbs/${b.slug}.webp`)).map((b) => b.slug)).toEqual([]);
  });
});

describe('techIcons', () => {
  it('has an icon for every listed technology', () => {
    const items = techStack.flatMap((g) => g.items);
    expect(items.filter((i) => !techIcons[i])).toEqual([]);
  });
});
