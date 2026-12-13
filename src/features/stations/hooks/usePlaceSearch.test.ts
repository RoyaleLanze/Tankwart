import { findPlaces } from "../api/places";
import type { PlaceResult } from "../logic/placeSearch";
import { usePlaceSearch as hookUnderTest } from "./usePlaceSearch";

jest.mock("../api/places", () => ({ findPlaces: jest.fn() }));
// Outside a component useState cannot run: slots that survive between calls act like state does
// between renders (the names start with "mock" so that the hoisted factory may use them).
const mockSlots: unknown[] = [];
let mockSlotIndex = 0;
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useState: (initial: unknown) => {
    const slot = mockSlotIndex++;
    if (!(slot in mockSlots)) mockSlots[slot] = initial;
    return [
      mockSlots[slot],
      (value: unknown) => {
        mockSlots[slot] = value;
      },
    ];
  },
}));

const findPlacesMock = jest.mocked(findPlaces);

const ULM: PlaceResult = { label: "Ulm", lat: 48.4, lng: 9.99 };
const NEU_ULM: PlaceResult = { label: "Neu-Ulm", lat: 48.39, lng: 10.01 };

/** Calls the hook directly; `render` re-reads the state after an action (no renderer here). */
function callHook() {
  const onChosen = jest.fn();
  const render = () => {
    mockSlotIndex = 0;
    return hookUnderTest(onChosen);
  };
  return { hook: render(), render, onChosen };
}

/** Types `text`, submits it and returns the hook as the next render shows it. */
function submitted(text: string) {
  const { hook, render, onChosen } = callHook();
  hook.setQuery(text);
  render().submit();
  return { next: render(), render, onChosen };
}

const silenceWarn = () => jest.spyOn(console, "warn").mockImplementation(() => undefined);
const listMissing = () =>
  findPlacesMock.mockImplementation(() => {
    throw new Error("list missing");
  });

describe("usePlaceSearch", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetAllMocks();
    mockSlots.length = 0;
  });

  describe("submit", () => {
    it("hands a single hit to onChosen and leaves no problem or choices", () => {
      findPlacesMock.mockReturnValue([ULM]);

      const { next, onChosen } = submitted("Ulm");

      expect(findPlacesMock).toHaveBeenCalledWith("Ulm");
      expect(onChosen).toHaveBeenCalledWith(ULM);
      expect(next.problem).toBeNull();
      expect(next.choices).toBeNull();
    });

    it("offers several hits for choice without choosing one", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);

      const { next, onChosen } = submitted("Ulm");

      expect(next.choices).toEqual([ULM, NEU_ULM]);
      expect(next.problem).toBeNull();
      expect(onChosen).not.toHaveBeenCalled();
    });

    it.each<[string, string, string]>([
      ["a single letter", "U", "tooShort"],
      ["only blanks", "   ", "tooShort"],
      ["no hit", "Xyzzy", "notFound"],
    ])("reports %s as the problem %s", (_name, text, problem) => {
      findPlacesMock.mockReturnValue([]);

      const { next, onChosen } = submitted(text);

      expect(next.problem).toBe(problem);
      expect(next.choices).toBeNull();
      expect(onChosen).not.toHaveBeenCalled();
    });
  });

  describe("choose and cancelChoice", () => {
    it("choose clears the choices and hands the place to onChosen", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);
      const { next, render, onChosen } = submitted("Ulm");

      next.choose(NEU_ULM);

      expect(onChosen).toHaveBeenCalledWith(NEU_ULM);
      expect(render().choices).toBeNull();
    });

    it("choose puts the label of the place into the field instead of the typed text", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);
      const { next, render } = submitted("Ulm");

      next.choose(NEU_ULM);

      expect(render().query).toBe("Neu-Ulm");
    });

    it("a single hit puts its label into the field", () => {
      findPlacesMock.mockReturnValue([ULM]);

      const { render } = submitted("ulm");

      expect(render().query).toBe("Ulm");
    });

    it("cancelChoice clears the choices but keeps the typed text", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);
      const { next, render, onChosen } = submitted("Ulm");

      next.cancelChoice();

      expect(render().choices).toBeNull();
      expect(render().query).toBe("Ulm");
      expect(onChosen).not.toHaveBeenCalled();
    });
  });

  describe("setQuery drops an old outcome", () => {
    it.each<[string, string]>([
      ["tooShort", "U"],
      ["notFound", "Xyzzy"],
    ])("the problem %s", (problem, text) => {
      findPlacesMock.mockReturnValue([]);
      const { next, render } = submitted(text);
      expect(next.problem).toBe(problem);

      next.setQuery("Ulm");

      expect(render().problem).toBeNull();
      expect(render().query).toBe("Ulm");
    });

    it("the problem loadError", () => {
      silenceWarn();
      listMissing();
      const { next, render } = submitted("Ulm");
      expect(next.problem).toBe("loadError");

      next.setQuery("Ulm ");

      expect(render().problem).toBeNull();
    });

    it("the choices", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);
      const { next, render } = submitted("Ulm");

      next.setQuery("Ulm-");

      expect(render().choices).toBeNull();
    });

    it("the outcome of a chosen place (choose)", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);
      const { next, render } = submitted("Ulm");
      next.choose(ULM);

      render().setQuery("Berlin");

      expect(render()).toMatchObject({ query: "Berlin", problem: null, choices: null });
    });
  });

  describe("reset", () => {
    it("clears the text and the outcome", () => {
      findPlacesMock.mockReturnValue([ULM, NEU_ULM]);
      const { next, render } = submitted("Ulm");

      next.reset();

      expect(render()).toMatchObject({ query: "", problem: null, choices: null });
    });
  });

  describe("when the place list cannot be loaded", () => {
    it("reports loadError, warns once and does not throw", () => {
      const warn = silenceWarn();
      listMissing();
      const { hook, render } = callHook();
      hook.setQuery("Ulm");

      expect(() => render().submit()).not.toThrow();

      expect(render().problem).toBe("loadError");
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it("searches again on a second submit", () => {
      silenceWarn();
      listMissing();
      const { hook, render, onChosen } = callHook();
      hook.setQuery("Ulm");
      render().submit();

      findPlacesMock.mockReturnValue([ULM]);
      render().submit();

      expect(findPlacesMock).toHaveBeenCalledTimes(2);
      expect(onChosen).toHaveBeenCalledWith(ULM);
      expect(render().problem).toBeNull();
    });
  });
});
