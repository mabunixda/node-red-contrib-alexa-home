const should = require("should");
const path = require("path");
const helper = require("node-red-node-test-helper");
const alexaNode = require("../alexa/alexa-home.js");
const TemplateManager = require("../alexa/template-manager");
const HueApiV2Handler = require("../alexa/hue-api-v2-handler");

helper.init(require.resolve("node-red"));

describe("Device types", function () {
  beforeEach(function (done) {
    helper.startServer(done);
  });

  afterEach(function (done) {
    helper.unload();
    helper.stopServer(done);
  });

  ["On/Off plug-in unit", "Color temperature light"].forEach(function (type) {
    it(`should keep devicetype "${type}"`, function (done) {
      const flow = [
        { id: "n1", type: "alexa-home", devicename: "Test", devicetype: type },
      ];
      helper.load(alexaNode, flow, function () {
        helper.getNode("n1").should.have.property("devicetype", type);
        done();
      });
    });
  });

  describe("Hue API v1 templates", function () {
    const tm = new TemplateManager(path.join(__dirname, "../alexa/templates"));
    const base = {
      on: false,
      bri: 254,
      x: 0.3127,
      y: 0.329,
      hue: 0,
      sat: 254,
      ct: 199,
      colormode: "ct",
      date: "2026-01-01T00:00:00",
    };
    const plug = Object.assign({}, base, {
      id: "p1",
      name: "Plug",
      uniqueid: "u1",
      devicetype: "On/Off plug-in unit",
      modelid: "LOM001",
      statemodelid: "LOM001",
      productname: "Hue smart plug",
      archetype: "plug",
    });
    const lamp = Object.assign({}, base, {
      id: "l1",
      name: "Lamp",
      uniqueid: "u2",
      devicetype: "Dimmable light",
      modelid: "LCT015",
      statemodelid: "LTW011",
      productname: "Hue color lamp",
      archetype: "sultanbulb",
    });

    it("should report a plug as Hue smart plug in the light list", function () {
      const list = JSON.parse(
        tm.renderJson("list.json", { lights: [plug, lamp], date: base.date }),
      );
      list.p1.type.should.equal("On/Off plug-in unit");
      list.p1.modelid.should.equal("LOM001");
      list.p1.productname.should.equal("Hue smart plug");
      list.p1.config.archetype.should.equal("plug");
    });

    it("should keep the previous values for lights", function () {
      const list = JSON.parse(
        tm.renderJson("list.json", { lights: [lamp], date: base.date }),
      );
      list.l1.modelid.should.equal("LCT015");
      list.l1.productname.should.equal("Hue color lamp");
      list.l1.config.archetype.should.equal("sultanbulb");
      JSON.parse(tm.render("get-state.json", lamp)).modelid.should.equal(
        "LTW011",
      );
    });
  });

  describe("Hue API v2 mapping", function () {
    const handler = new HueApiV2Handler({}, null);

    it("should map a plug to archetype, model and product of a Hue smart plug", function () {
      handler
        .mapDeviceTypeToArchetype("On/Off plug-in unit")
        .should.equal("plug");
      handler.getModelId("On/Off plug-in unit").should.equal("LOM001");
      handler
        .getProductName("On/Off plug-in unit")
        .should.equal("Hue smart plug");
    });
  });
});
