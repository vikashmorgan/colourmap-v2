import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The robot and Mars need WebGL; the panel only has to drive them.
const scene = {
  setRobot: vi.fn(),
  setFocus: vi.fn(),
  setWalk: vi.fn(),
  setShip: vi.fn(),
  face: vi.fn(),
  resize: vi.fn(),
  hold: vi.fn(),
  drag: vi.fn(),
  release: vi.fn(),
  nudge: vi.fn(),
  zoomBy: vi.fn(),
  dispose: vi.fn(),
};
const opened = vi.fn();
vi.mock('@/components/robot-builder/scene', () => ({
  BuilderScene: class {
    constructor(_: HTMLCanvasElement, first: unknown) {
      opened(first);
      // biome-ignore lint/correctness/noConstructorReturn: hands the shared mock to the panel.
      return scene;
    }
  },
}));

// The menu is drawn with WebGL.
vi.mock('@/components/robots/menu-parts', () => ({ drawMenu: () => ({ title: 'data:,' }) }));

vi.mock('@/components/robot-builder/portrait', () => ({
  headOf: vi.fn(),
  photograph: () => ['data:image/webp;mine'],
}));

const account = vi.hoisted(() => ({ meet: null as null | (() => Promise<unknown>) }));
vi.mock('@/lib/my-robot', async (original) => {
  const real = await original<typeof import('@/lib/my-robot')>();
  return { ...real, meetRobot: () => account.meet?.() ?? real.meetRobot() };
});

import { ALIEN_STARTS, BUILD_KEY, DEFAULT_BUILD, STARTS } from '@/lib/art/robot-build';
import { SPACE_DESIGN_KEY } from '@/lib/art/space-design';
import RobotBuilder from './RobotBuilder';

/** The robot kept here, without the time it was kept. */
const saved = () => {
  const { at: _, ...robot } = JSON.parse(window.localStorage.getItem(BUILD_KEY) ?? '{}');
  return robot;
};
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** Opens an area of the strip, and in it a part if one is given. */
const tab = (area: string, part?: string) => {
  const inList = (list: number, name: string) =>
    fireEvent.click(within(screen.getAllByRole('tablist')[list]).getByRole('tab', { name }));
  inList(0, area);
  if (part) inList(1, part);
};
const parts = () =>
  // A part on its own needs no tabs, so they are hidden then.
  within(screen.getAllByRole('tablist', { hidden: true })[1])
    .getAllByRole('tab', { hidden: true })
    .map((t) => t.textContent);
const open = async () => {
  render(<RobotBuilder />);
  await waitFor(() => expect(screen.queryByText('Landing on Mars…')).toBeNull());
};

describe('the robot builder', () => {
  beforeEach(() => {
    for (const f of [...Object.values(scene), opened]) f.mockReset();
    scene.setShip.mockResolvedValue(undefined);
    window.localStorage.clear();
    window.history.replaceState(null, '', '/robot-builder');
    account.meet = null;
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('opens with the first robot, then with the one you left', async () => {
    await open();
    expect(opened).toHaveBeenCalledWith(DEFAULT_BUILD);
    expect(screen.getByRole('link', { name: 'Small robots' })).toBeTruthy();
    tab('Head');
    tap('Bell');
    cleanup();
    expect(scene.dispose).toHaveBeenCalled();
    await open();
    expect(opened).toHaveBeenLastCalledWith({ ...DEFAULT_BUILD, head: 'bell' });
  });

  it('takes a newer robot from your account, unless you are already building', async () => {
    const newest = { ...DEFAULT_BUILD, head: 'anvil' } as const;
    let answer = (_: typeof newest) => {};
    account.meet = () =>
      new Promise((done) => {
        answer = done;
      });
    await open();
    await act(async () => answer(newest));
    expect(scene.setRobot).toHaveBeenLastCalledWith(newest);
    cleanup();
    scene.setRobot.mockClear();
    await open();
    tab('Head');
    tap('Bell');
    await act(async () => answer(newest));
    expect(scene.setRobot).toHaveBeenCalledTimes(1);
    expect(saved().head).toBe('bell');
  });

  it('puts a chosen part on the robot, marks it and keeps it', async () => {
    await open();
    tab('Back');
    tap('Twin jetpack');
    expect(scene.setRobot).toHaveBeenLastCalledWith({ ...DEFAULT_BUILD, back: 'jets' });
    expect(saved().back).toBe('jets');
    expect(screen.getByRole('button', { name: 'Twin jetpack' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Nothing' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });

  it('looks at the part you are choosing', async () => {
    await open();
    for (const [name, focus] of [
      ['Head', 'head'],
      ['Back', 'back'],
      ['Paint', 'whole'],
    ]) {
      tab(name);
      expect(scene.setFocus).toHaveBeenLastCalledWith(focus);
      expect(screen.getByRole('tab', { name }).getAttribute('aria-selected')).toBe('true');
    }
  });

  it('opens an area at the part you left, and shows one part at a time', async () => {
    await open();
    tab('Body', 'Arms');
    expect(scene.setFocus).toHaveBeenLastCalledWith('chest');
    expect(screen.getByRole('button', { name: 'Pistons' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Square box' })).toBeNull();
    tab('Head');
    tab('Body');
    expect(screen.getByRole('tabpanel', { name: 'Arms' })).toBeTruthy();
    expect(scene.setFocus).toHaveBeenLastCalledWith('chest');
  });

  it('paints from the pots, or in a colour mixed by hand', async () => {
    await open();
    tab('Paint');
    fireEvent.click(screen.getAllByRole('button', { name: 'Petrol' })[0]);
    expect(saved().main).toBe('#2f5a63');
    // The menu wears the robot's paint.
    const menu = screen.getByRole('complementary').parentElement;
    expect(menu?.style.getPropertyValue('--paint')).toBe('#2f5a63');
    tab('Paint', 'Second');
    fireEvent.change(screen.getByLabelText('Second paint: mix your own'), {
      target: { value: '#ff3366' },
    });
    expect(saved()).toMatchObject({ main: '#2f5a63', second: '#ff3366' });
  });

  it('shows a cape whole from behind, in a colour of its own', async () => {
    await open();
    tab('Back');
    expect(parts()).toEqual(['Gear', 'Capes']);
    expect(screen.queryByRole('button', { name: 'Torn cape' })).toBeNull();
    tab('Back', 'Capes');
    tap('Torn cape');
    expect(scene.setFocus).toHaveBeenLastCalledWith('behind');
    tab('Back', 'Cape colour');
    tap('Moss');
    expect(saved()).toMatchObject({ back: 'torncape', capeDye: 'moss', dye: 'burgundy' });
    tab('Back', 'Capes');
    tap('No cape');
    expect(saved().back).toBe('none');
    expect(parts()).toEqual(['Gear', 'Capes']);
  });

  it('puts no mouth on a small head, or on a head that is a mouth itself', async () => {
    await open();
    tab('Head');
    expect(parts()).toContain('Mouth');
    tab('Head', 'Size');
    tap('Small, no lower part');
    expect(saved().size).toBe('short');
    expect(parts()).not.toContain('Mouth');
    tap('Whole head');
    tab('Head', 'Shape');
    tap('Opening tin');
    expect(parts()).not.toContain('Mouth');
  });

  it('offers a head that is a lamp only what goes round all of it, and no hat', async () => {
    await open();
    tab('Head', 'Shape');
    tap('Light bulb');
    expect(parts()).toEqual(['Shape', 'Hats']);
    expect(saved().head).toBe('bulb');
    tab('Head', 'Hats');
    expect(screen.queryByRole('button', { name: 'Cowboy hat' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Glass bubble' })).toBeTruthy();
  });

  it('puts one hat on at a time, with nothing on top, and a helmet over the whole head', async () => {
    await open();
    tab('Head', 'Hats');
    tap('Crocodile hat');
    expect(saved().bubble).toBe('teeth');
    expect(parts()).not.toContain('On top');
    tap('Glass bubble');
    expect(saved().bubble).toBe('glass');
    tab('Head', 'On top');
    expect(screen.queryByRole('button', { name: 'Antennas' })).toBeNull();
    tab('Head', 'Hats');
    tap('Rider helmet');
    expect(parts()).toEqual(['Hats']);
    tap('Nothing');
    expect(parts()).toContain('Eyes');
    expect(parts()).toContain('On top');
  });

  it('asks how a hat is worn only when there is one, a bit loose until you choose', async () => {
    await open();
    tab('Head', 'Hats');
    expect(parts()).not.toContain('Hat tilt');
    tap('Officer cap');
    expect(saved()).toMatchObject({ bubble: 'peaked', tilt: 'loose' });
    tab('Head', 'Hat tilt');
    tap('Pushed back');
    expect(saved()).toMatchObject({ bubble: 'peaked', tilt: 'back' });
    tab('Head', 'Hats');
    tap('Hood');
    expect(parts()).not.toContain('Hat tilt');
  });

  it("gives the rider's suit in ochre, in place of chest, arms and legs", async () => {
    await open();
    tab('Clothes');
    tap('Rider suit');
    expect(saved()).toMatchObject({ coat: 'rider', dye: 'ochre' });
    expect(parts()).toEqual(['Jacket', 'Jacket colour']);
    tab('Body');
    expect(parts()).toEqual(['Build']);
  });

  it('turns round to show a star painted on the back, and stays far off for a whole new robot', async () => {
    await open();
    tab('Paint', 'Painted star');
    expect(scene.setFocus).toHaveBeenLastCalledWith('chest');
    tap('On the back');
    expect(saved().star).toBe('back');
    expect(scene.setFocus).toHaveBeenLastCalledWith('back');
    tap('On the chest');
    expect(scene.setFocus).toHaveBeenLastCalledWith('chest');
    tab('Start');
    tap('Biker');
    expect(saved().star).toBe('none');
    expect(scene.setFocus).toHaveBeenLastCalledWith('whole');
  });

  it('zooms in on what you are choosing, or on the head, and back out to the whole body', async () => {
    await open();
    tap('Zoom in');
    expect(scene.setFocus).toHaveBeenLastCalledWith('head');
    tap('Zoom out');
    expect(scene.setFocus).toHaveBeenLastCalledWith('whole');
    tab('Body', 'Chest');
    tap('Zoom out');
    expect(scene.setFocus).toHaveBeenLastCalledWith('whole');
    // What you pick now is still seen on all of him.
    tap('Drum');
    expect(scene.setFocus).toHaveBeenLastCalledWith('whole');
    tap('Zoom in');
    expect(scene.setFocus).toHaveBeenLastCalledWith('chest');
  });

  it('shows the parts themselves on the shelves, on a drawing until you pick a place', async () => {
    await open();
    tab('Head');
    const shelf = screen.getByRole('button', { name: 'Bell' }).querySelector('i');
    expect(shelf?.style.backgroundImage).toContain('/robot-builder/parts/head-bell.webp');
    expect(screen.getByText('1.80 m')).toBeTruthy();
    tab('Place');
    tap('Day on Mars');
    expect(screen.queryByText('1.80 m')).toBeNull();
    expect(saved().place).toBe('mars');
  });

  it('walks, and stands again', async () => {
    await open();
    tap('Walk');
    expect(scene.setWalk).toHaveBeenLastCalledWith(true);
    tap('Walk');
    expect(scene.setWalk).toHaveBeenLastCalledWith(false);
  });

  it('asks for the jacket colour only when there is a jacket', async () => {
    await open();
    tab('Clothes');
    expect(parts()).toEqual(['Jacket', 'Legs', 'Knees']);
    tap('Poncho');
    expect(parts()).toContain('Jacket colour');
    tab('Clothes', 'Legs');
    tap('Loose');
    expect(parts()).toContain('Cloth');
  });

  it('starts from a ready-made robot or a surprise, and stays where you are', async () => {
    await open();
    tab('Place');
    tap('In orbit');
    tab('Start');
    tap('Cosmonaut');
    const cosmonaut = STARTS.find((s) => s.name === 'Cosmonaut')?.build;
    expect(saved()).toEqual({ ...cosmonaut, place: 'orbit' });
    tap('Surprise me');
    expect(saved()).not.toEqual({ ...cosmonaut, place: 'orbit' });
    expect(saved().place).toBe('orbit');
  });

  describe('as an alien', () => {
    it('starts from one of them, then goes on to its clothes', async () => {
      await open();
      expect(parts()).toEqual(['Robots', 'Aliens', 'Then clothes']);
      tab('Start', 'Aliens');
      tap('Pineapple');
      const pine = ALIEN_STARTS.find((s) => s.name === 'Pineapple')?.build;
      expect(saved()).toEqual({ ...pine, place: 'drawing' });
      tab('Start', 'Then clothes');
      expect(parts()).toEqual(['Jacket', 'Legs', 'Cloth']);
      tap('Daisy shirt');
      expect(saved()).toMatchObject({ kind: 'pine', coat: 'groovy-daisy' });
      tab('Clothes', 'Legs');
      expect(screen.queryByRole('button', { name: 'Thin metal legs' })).toBeNull();
      // Start is as you left it, not on the way to the clothes.
      tab('Start');
      expect(screen.getByRole('button', { name: 'Pineapple' })).toBeTruthy();
    });

    it('changes its face, glasses and skin, and keeps what it wears', async () => {
      await open();
      tab('Start', 'Aliens');
      tap('Pineapple');
      tab('Head', 'Face');
      expect(parts()).toEqual(['Face', 'Glasses']);
      tap('One eye');
      expect(parts()).toContain('Glass bubble');
      tap('Veils');
      expect(saved()).toMatchObject({ kind: 'veil', skin: 'red', coat: 'groovy-sheepskin' });
      tab('Head', 'Glasses');
      tap('Welding goggles');
      tab('Paint');
      tap('Violet');
      expect(saved()).toMatchObject({ kind: 'veil', skin: 'violet', shades: 'weld' });
      tab('Body');
      expect(parts()).toEqual(['Build']);
    });

    it('has paint only for the gear on its back', async () => {
      await open();
      tab('Start', 'Aliens');
      tap('Quiff');
      tab('Paint');
      expect(parts()).toEqual(['Skin']);
      tab('Back');
      tap('Twin jetpack');
      tab('Paint');
      expect(parts()).toEqual(['Skin', 'Gear', 'Second']);
    });
  });

  describe('before a fight', () => {
    const chrome = { ...DEFAULT_BUILD, ...STARTS.find((s) => s.id === 'chrome')?.build };
    const mine = { ...DEFAULT_BUILD, head: 'bell' } as const;
    const choose = async (build?: typeof DEFAULT_BUILD) => {
      window.localStorage.setItem(BUILD_KEY, JSON.stringify(mine));
      const onDone = vi.fn();
      render(
        <RobotBuilder fight={{ label: 'Choose your arena', onDone, build, leave: '/fights' }} />,
      );
      await waitFor(() => expect(screen.queryByText('Landing on Mars…')).toBeNull());
      return onDone;
    };

    it('opens on the ready-made characters with your own robot first, and a way back', async () => {
      await choose();
      expect(screen.getByRole('heading').textContent).toBe('Choose your robot');
      expect(opened).toHaveBeenCalledWith(mine);
      const names = within(screen.getByRole('tabpanel')).getAllByRole('button');
      expect(names.slice(0, 3).map((b) => b.textContent)).toEqual([
        'Your robot',
        'Ochre',
        'Chrome',
      ]);
      expect(names[0].getAttribute('aria-pressed')).toBe('true');
      // The wheel is behind you, and your own head on the shelf.
      expect(screen.getByTestId('wheel')).toBeTruthy();
      await waitFor(() =>
        expect(names[0].querySelector('i')?.style.backgroundImage).toContain('mine'),
      );
      expect(screen.getByRole('link', { name: 'Leave' }).getAttribute('href')).toBe('/fights');
      expect(screen.queryByRole('link', { name: 'Rebel town' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Small robots' })).toBeNull();
    });

    it('hands over the robot you see, and leaves your own as it was', async () => {
      const onDone = await choose();
      tap('Chrome');
      tap('Choose your arena');
      expect(onDone).toHaveBeenLastCalledWith(chrome);
      tap('Surprise me');
      // Whoever it is, it can be painted.
      tab('Paint');
      const paints = within(screen.getByRole('tabpanel')).getAllByRole('button');
      const fresh = paints.find((b) => b.getAttribute('aria-pressed') === 'false') as HTMLElement;
      fireEvent.click(fresh);
      expect(fresh.getAttribute('aria-pressed')).toBe('true');
      expect(saved()).toEqual(mine);
      tab('Start');
      tap('Your robot');
      tap('Choose your arena');
      expect(onDone).toHaveBeenLastCalledWith(mine);
    });

    it('makes another robot yours only when you say so', async () => {
      await choose();
      expect(screen.queryByRole('button', { name: 'Make it mine' })).toBeNull();
      tap('Chrome');
      tap('Make it mine');
      expect(saved()).toEqual(chrome);
      expect(screen.queryByRole('button', { name: 'Make it mine' })).toBeNull();
    });

    it('opens with who you were the last time, also when your account answers', async () => {
      account.meet = async () => ({ ...mine, head: 'anvil' });
      await choose(chrome);
      expect(opened).toHaveBeenCalledWith(chrome);
      tap('Your robot');
      expect(scene.setRobot).toHaveBeenLastCalledWith({ ...mine, head: 'anvil' });
    });
  });

  it('spins by a drag and by the arrow keys, and comes closer by a pinch or the wheel', async () => {
    await open();
    const canvas = screen.getByRole('img');
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 130, clientY: 112 });
    expect(scene.hold).toHaveBeenCalled();
    expect(scene.drag.mock.calls[0].slice(0, 2)).toEqual([30, 12]);
    fireEvent.pointerDown(canvas, { pointerId: 2, clientX: 130, clientY: 212 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 130, clientY: 312 });
    expect(scene.zoomBy).toHaveBeenLastCalledWith(2);
    expect(scene.drag).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(canvas, { pointerId: 1 });
    expect(scene.release).not.toHaveBeenCalled();
    fireEvent.pointerUp(canvas, { pointerId: 2 });
    expect(scene.release).toHaveBeenCalled();
    // A finger that is not down does nothing.
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 0, clientY: 0 });
    expect(scene.drag).toHaveBeenCalledTimes(1);
    fireEvent.wheel(canvas, { deltaY: -100 });
    expect(scene.zoomBy.mock.lastCall?.[0]).toBeGreaterThan(1);
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(scene.nudge).toHaveBeenLastCalledWith(0.2, 0);
    fireEvent.keyDown(canvas, { key: 'ArrowUp' });
    expect(scene.nudge).toHaveBeenLastCalledWith(0, 0.12);
    fireEvent.keyDown(canvas, { key: 'a' });
    expect(scene.nudge).toHaveBeenCalledTimes(2);
  });

  describe('with your ship', () => {
    const painted = { ship: 'talon', colour: 'ember', wear: 'worn', neon: 'ice', lines: 'edges' };
    const ship = () => JSON.parse(window.localStorage.getItem(SPACE_DESIGN_KEY) ?? '{}');
    beforeEach(() => window.localStorage.setItem(SPACE_DESIGN_KEY, JSON.stringify(painted)));

    it('opens on the ship when you come from it, with the way back', async () => {
      window.history.replaceState(null, '', '/robot-builder?from=hangar');
      await open();
      expect(parts()[0]).toBe('Match');
      expect(scene.setShip.mock.lastCall?.[0]).toMatchObject({ ship: 'talon', colour: 'ember' });
      expect(screen.getByRole('link', { name: 'Hangar' }).getAttribute('href')).toBe(
        '/geometry-field/mothership',
      );
      tap('With ship');
      expect(scene.setShip.mock.lastCall?.[0]).toBeNull();
    });

    it('opens as ever from the main menu, and leads back there', async () => {
      window.history.replaceState(null, '', '/robot-builder?from=menu');
      await open();
      expect(scene.setShip.mock.lastCall?.[0]).toBeNull();
      expect(screen.getByRole('link', { name: 'Main menu' })).toBeDefined();
    });

    it('matches the robot to the ship in one tap', async () => {
      await open();
      tap('Match ship');
      expect(saved()).toMatchObject({ main: '#c23a22', light: 'blue', head: DEFAULT_BUILD.head });
      expect(scene.setShip.mock.lastCall?.[0]).toMatchObject({ colour: 'ember' });
      tab('Ship');
      const on = screen.getByRole('button', { name: 'Robot like ship' });
      expect(on.getAttribute('aria-pressed')).toBe('true');
    });

    it('matches the ship to the robot too', async () => {
      await open();
      tab('Ship');
      tap('Ship like robot');
      expect(ship()).toMatchObject({ ship: 'talon', neon: 'amber' });
      expect(ship().colour).not.toBe('ember');
    });

    it('changes the ship itself, shows its reactors from behind, and lights it with a neon', async () => {
      window.localStorage.setItem(SPACE_DESIGN_KEY, JSON.stringify({ ...painted, lines: 'none' }));
      await open();
      tab('Ship', 'Metal');
      tap('Gold');
      expect(ship()).toMatchObject({ colour: 'gold', ship: 'talon' });
      tab('Ship', 'Reactors');
      expect(scene.face.mock.lastCall?.[0]).toBeGreaterThan(2);
      tab('Ship', 'Neon');
      expect(scene.face.mock.lastCall?.[0]).toBeLessThan(1);
      tap('Red');
      expect(ship()).toMatchObject({ neon: 'red', lines: 'edges' });
    });

    it('opens the ship, and only then offers its front window', async () => {
      await open();
      tab('Ship', 'Windows');
      expect(screen.queryByRole('tab', { name: 'Front window' })).toBeNull();
      tap('Open top');
      expect(ship()).toMatchObject({ glass: 'open', screen: 'none' });
      tab('Ship', 'Front window');
      tap('Round window');
      expect(ship()).toMatchObject({ glass: 'open', screen: 'round' });
    });
  });

  it('shuffles the robot in the same paints', async () => {
    await open();
    tab('Paint', 'Main');
    tap('Petrol');
    const before = saved();
    // A robot again, not one of the aliens.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    tap('Shuffle, same paints');
    const { main, second, finish, trim, light } = before;
    expect(saved()).toMatchObject({ main, second, finish, trim, light });
    expect(saved()).not.toEqual(before);
  });

  it('saves a robot and a ship, brings them back, and takes them out', async () => {
    await open();
    tab('Saved');
    expect(screen.getByText(/Nothing here yet/)).toBeDefined();
    tap('Match ship');
    tap('Save');
    const pair = saved();
    tap('Shuffle, same paints');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDefined();
    tab('Ship', 'Metal');
    tap('Gold');
    tab('Saved', 'Together');
    fireEvent.click(within(screen.getByRole('tabpanel')).getByRole('button'));
    expect(saved()).toEqual(pair);
    expect(JSON.parse(localStorage.getItem(SPACE_DESIGN_KEY) ?? '{}').colour).toBe('chrome');
    tab('Saved', 'Ships');
    expect(screen.getByRole('button', { name: 'Chrome garage ship' })).toBeDefined();
    tap('Saved');
    expect(screen.getByText(/Nothing here yet/)).toBeDefined();
    expect(saved()).toEqual(pair);
  });

  it('says so when the browser keeps nothing', async () => {
    await open();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    tap('Bulldog');
    expect(screen.getByText(/does not keep what you make/)).toBeTruthy();
    expect(scene.setRobot).toHaveBeenCalled();
  });

  it('says so when the 3D cannot open', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    opened.mockImplementation(() => {
      throw new Error('no WebGL');
    });
    render(<RobotBuilder />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
