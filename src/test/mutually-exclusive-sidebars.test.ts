import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Teacher classroom navigation', () => {
  const teacherShellJsPath = path.resolve(__dirname, '../../public/pokeayman/teacher-shell.js');
  const teacherShellCssPath = path.resolve(__dirname, '../../public/pokeayman/teacher-shell.css');
  const responsiveCssPath = path.resolve(__dirname, '../../public/pokeayman/responsive.css');

  const teacherShellJs = fs.readFileSync(teacherShellJsPath, 'utf-8');
  const teacherShellCss = fs.readFileSync(teacherShellCssPath, 'utf-8');
  const responsiveCss = fs.readFileSync(responsiveCssPath, 'utf-8');


  it('keeps one collapsible sidebar and no right-hand controls', () => {
    expect(teacherShellJs).toContain('function toggleSidebar');
    expect(teacherShellJs).toContain("if (!isDesktopView()) return;");
    expect(teacherShellJs).toContain("side.id = 'ts-sidebar'");
    expect(teacherShellJs).not.toMatch(/ts-rail|toggleRail|ts-award-student|ts-top3/);
    expect(teacherShellCss + responsiveCss).not.toContain('ts-rail');
    expect(teacherShellCss).toContain('transition: padding');
  });

  it('preserves mobile navigation and wraps tools into rows', () => {
    expect(responsiveCss).toContain('#ts-bottom');
    expect(responsiveCss).toContain('html body.ts-on #ts-sidebar > .ts-nav');
    expect(responsiveCss).toContain('--tool-basis:30%');
    expect(responsiveCss).toContain('@media (max-width: 1024px)');
  });

  it('keeps the class actions and logout in the remaining workspace', () => {
    expect(teacherShellJs).toContain('data-ts="logout"');
    expect(teacherShellJs).toContain('<span>Log out</span>');
    expect(teacherShellJs).toContain("openHeroActionDialog('add'");
    expect(teacherShellJs).toContain('ts-hero-actions');
    expect(teacherShellCss).toContain('.ts-logout:hover');
  });

  it('centers game actions in the space available beside the left sidebar', () => {
    const games = fs.readFileSync(path.resolve(__dirname, '../../public/pokeayman/games-arcade.css'), 'utf-8');
    expect(teacherShellCss).toContain('--ts-content-left: 82px');
    for (const css of [games, teacherShellCss]) {
      expect(css).toContain('calc(50vw + var(--ts-content-left, 0px) / 2)');
      expect(css).not.toContain('--ts-content-right');
    }
  });
});
