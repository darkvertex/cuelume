import type { SoundRecipe } from "./layers.js";
import type { SoundName } from "./recipes.js";
import { THEMES, isThemeName, type ThemeName } from "./themes.js";

type Recipes = Readonly<Record<string, SoundRecipe>>;
declare const cues: unique symbol;

/** A named, opaque theme. Cue includes inherited names, Own only explicit overrides. */
export type Pack<Name extends string = string, Cue extends string = string, Own extends string = string> = {
  readonly name: Name;
  readonly [cues]: { all: Cue; own: Own };
};

type Source = ThemeName | Pack;
type Keys<S extends Source, K extends "all" | "own"> = S extends Pack ? S[typeof cues][K] : SoundName;

const contents = new WeakMap<Pack, { all: Recipes; own: Recipes }>();

function read(source: Source) {
  if (isThemeName(source)) return { all: THEMES[source], own: THEMES[source] };
  const data = contents.get(source);
  if (!data) throw new TypeError("Expected a built-in theme or a pack created by cuelume");
  return data;
}

export function getRecipes(pack: Pack): Recipes {
  return read(pack).all;
}

function build<Name extends string, Cue extends string, Own extends string>(
  name: Name, all: Recipes, own: Recipes,
): Pack<Name, Cue, Own> {
  const pack = Object.freeze({ name }) as Pack<Name, Cue, Own>;
  contents.set(pack, { all, own });
  return pack;
}

/** Inherit every cue of a single parent, or the default palette if omitted. */
export function definePack<Name extends string, C extends string, Parent extends Source = "default">(
  definition: { name: Name; extends?: Parent; sounds: Record<C, SoundRecipe> },
): Pack<Name, Keys<Parent, "all"> | C, C> {
  const { name, sounds } = definition;
  const parent = read(definition.extends === undefined ? "default" : definition.extends);
  return build(name, { ...parent.all, ...sounds }, sounds);
}

/** Resolve the first source fully. Later sources contribute only explicit definitions. */
export function combinePacks<Name extends string, Base extends Source, Rest extends Source[]>(
  name: Name, sources: readonly [Base, ...Rest],
): Pack<Name, Keys<Base, "all"> | Keys<Rest[number], "own">, Keys<Base | Rest[number], "own">> {
  const [first, ...rest] = sources;
  const base = read(first);
  const own = { ...base.own };
  for (const source of rest) Object.assign(own, read(source).own);
  return build(name, { ...base.all, ...own }, own);
}
