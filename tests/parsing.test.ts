import { describe, test, expect, assert, expectTypeOf } from "vitest";
import { getClient, getParser } from "./util/client.ts";
import { fetchMock } from "./util/fetch.ts";
import { getError } from "./util/get-error.ts";
import { OaiPmh, parseNodeList, type XMLDOMParser } from "#src/index";
import { DOMParser } from "linkedom";

describe("base OAI-PMH data validation", () => {
  test("empty response", async () => {
    const client = getClient();

    using _ = fetchMock.response({ verb: "Identify" });

    const error = await getError(() => client.identify());
    expect(error).toMatchSnapshot();
  });

  test("no default dom parser error", async () => {
    const error = await getError(
      () => new OaiPmh({ baseUrl: "http://mock.api" }),
    );

    expect(error).toMatchSnapshot();
  });

  test("XML parser accepts browser and linkedom constructors", () => {
    expectTypeOf<typeof globalThis.DOMParser>().toExtend<XMLDOMParser>();
    expectTypeOf<typeof DOMParser>().toExtend<XMLDOMParser>();
    expectTypeOf<
      new () => {
        parseFromString(xml: string, mimeType: "text/xml"): string;
      }
    >().not.toExtend<XMLDOMParser>();
  });

  test("default dom parser", () => {
    const originalDOMParser = globalThis.DOMParser;
    globalThis.DOMParser = DOMParser as typeof globalThis.DOMParser;
    try {
      expect(() => new OaiPmh({ baseUrl: "http://mock.api" })).not.toThrow();
    } finally {
      globalThis.DOMParser = originalDOMParser;
    }
  });

  test("xml parser works", () => {
    const parseXml = getParser();
    expect(
      parseNodeList(parseXml("<hello>Friend</hello>").childNodes),
    ).toMatchSnapshot();
  });

  test("xml parser ignores certain node types", () => {
    const parseXml = getParser();
    assert.strictEqual(
      parseNodeList(
        parseXml(
          // linkedom doesn't parse processing instructions,
          // so the test doesn't cover it, but that's fine
          '<?xml version="1.0"?><!doctype html><!-- COMMENT -->',
        ).childNodes,
      ),
      "",
    );
  });

  test("xml parser with differing text nodes", () => {
    const parseXml = getParser();
    expect(
      parseNodeList(
        parseXml(
          "Here is a CDATA section: <![CDATA[ < > & ]]> with all kinds of unescaped text.",
        ).childNodes,
      ),
    ).toMatchSnapshot();
  });

  test("xml with namespaced elements", () => {
    const parseXml = getParser();
    expect(
      parseNodeList(parseXml("<pre:fixed>Prefixed</pre:fixed>").childNodes),
    ).toMatchSnapshot();
  });

  // TODO: How to test this? Cannot create document fragment via linkedom I believe
  // oxlint-disable-next-line vitest/warn-todo
  test.todo("xml parser throws for certain node types");

  // oxlint-disable-next-line vitest/warn-todo
  test.todo("expected attributes missing or no attributes at all");

  // oxlint-disable-next-line vitest/warn-todo
  test.todo("missing object node or nodes with specific key");
  // oxlint-disable-next-line vitest/warn-todo
  test.todo("missing string node or nodes with specific key");
  // oxlint-disable-next-line vitest/warn-todo
  test.todo("node is of type text whereas it was supposed to be an object");
  // oxlint-disable-next-line vitest/warn-todo
  test.todo("node is of type object whereas it was supposed to a string");
});
