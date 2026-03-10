// test/SimpleDEX.test.js  — Hardhat 3 / Node.js built-in test runner
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { network } from "hardhat";

let ethers;
let token, dex;
let owner, user1;

const toWei = (n) => ethers.parseUnits(n.toString(), 18);
const fromWei = (n) => Number(ethers.formatEther(n));

async function deploy() {
  const conn = await network.connect();
  ethers = conn.ethers;

  [owner, user1] = await ethers.getSigners();

  const DemoToken = await ethers.getContractFactory("DemoToken");
  token = await DemoToken.deploy("Demo Token", "DMT", 1_000_000);
  await token.waitForDeployment();

  const SimpleDEX = await ethers.getContractFactory("SimpleDEX");
  dex = await SimpleDEX.deploy(await token.getAddress());
  await dex.waitForDeployment();

  await token.mint(user1.address, toWei(10_000));
}

async function seedPool() {
  const ethAmt = ethers.parseEther("10.0");
  const tokenAmt = toWei(10_000);
  await token.approve(await dex.getAddress(), tokenAmt);
  await dex.addLiquidity(tokenAmt, { value: ethAmt });
}

// ── DemoToken ──────────────────────────────────────────────────────────────────

describe("DemoToken", async function () {
  before(async () => { await deploy(); });

  it("name и symbol установлены правильно", async function () {
    assert.equal(await token.name(), "Demo Token");
    assert.equal(await token.symbol(), "DMT");
  });

  it("начальный баланс задеплоен на owner", async function () {
    const expected = 1_000_000n * 10n ** 18n;
    const balance = await token.balanceOf(owner.address);
    assert.equal(balance, expected);
  });

  it("только owner может mintить токены — revert", async function () {
    try {
      await token.connect(user1).mint(user1.address, toWei(100));
      assert.fail("Should have reverted");
    } catch (e) {
      assert.ok(
        e.message.includes("OwnableUnauthorizedAccount") ||
        e.message.includes("revert"),
        `Expected revert, got: ${e.message}`
      );
    }
  });

  it("owner mintит токены успешно", async function () {
    const before = await token.balanceOf(user1.address);
    await token.mint(user1.address, toWei(500));
    const after = await token.balanceOf(user1.address);
    assert.equal(after - before, toWei(500));
  });
});

// ── addLiquidity ───────────────────────────────────────────────────────────────

describe("addLiquidity", async function () {
  before(async () => { await deploy(); });

  it("первое добавление инициализирует пул", async function () {
    const ethAmt = ethers.parseEther("1.0");
    const tokenAmt = toWei(1000);
    await token.approve(await dex.getAddress(), tokenAmt);
    await dex.addLiquidity(tokenAmt, { value: ethAmt });

    const [ethRes, tokenRes] = await dex.getReserves();
    assert.equal(ethRes, ethAmt);
    assert.equal(tokenRes, tokenAmt);
  });

  it("revert если ETH не отправлен", async function () {
    await token.approve(await dex.getAddress(), toWei(1000));
    try {
      await dex.addLiquidity(toWei(1000), { value: 0 });
      assert.fail("Should have reverted");
    } catch (e) {
      assert.ok(e.message.includes("ETH required"), `Got: ${e.message}`);
    }
  });
});

// ── AMM math ───────────────────────────────────────────────────────────────────

describe("x*y=k price math", async function () {
  before(async () => { await deploy(); await seedPool(); });

  it("getTokenAmountForETH: 1 ETH в пуле 10/10000 → ≈909 DMT", async function () {
    const ethIn = ethers.parseEther("1.0");
    const tokenOut = await dex.getTokenAmountForETH(ethIn);
    const out = fromWei(tokenOut);
    assert.ok(out > 909 && out < 910, `Expected ~909.09, got ${out}`);
  });

  it("getETHAmountForToken: 1000 DMT → ≈0.909 ETH", async function () {
    const tokenIn = toWei(1000);
    const ethOut = await dex.getETHAmountForToken(tokenIn);
    const out = fromWei(ethOut);
    assert.ok(out > 0.909 && out < 0.910, `Expected ~0.909, got ${out}`);
  });

  it("getPrice: 1 ETH = 1000 DMT для пула 10ETH/10000DMT", async function () {
    const price = await dex.getPrice();
    assert.equal(price, toWei(1000));
  });
});

// ── swapETHForToken ────────────────────────────────────────────────────────────

describe("swapETHForToken", async function () {
  before(async () => { await deploy(); await seedPool(); });

  it("пользователь получает токены за ETH", async function () {
    const ethIn = ethers.parseEther("1.0");
    const expectedOut = await dex.getTokenAmountForETH(ethIn);
    const balBefore = await token.balanceOf(user1.address);

    await dex.connect(user1).swapETHForToken(0, { value: ethIn });

    const balAfter = await token.balanceOf(user1.address);
    assert.equal(balAfter - balBefore, expectedOut);
  });

  it("slippage-защита: revert если minTokenOut слишком высокий", async function () {
    try {
      await dex.connect(user1).swapETHForToken(
        toWei(5000),
        { value: ethers.parseEther("1.0") }
      );
      assert.fail("Should have reverted");
    } catch (e) {
      assert.ok(e.message.includes("Slippage"), `Got: ${e.message}`);
    }
  });
});

// ── swapTokenForETH ────────────────────────────────────────────────────────────

describe("swapTokenForETH", async function () {
  before(async () => { await deploy(); await seedPool(); });

  it("пользователь получает ETH за токены", async function () {
    const tokenIn = toWei(1000);
    const expectedEth = await dex.getETHAmountForToken(tokenIn);

    await token.connect(user1).approve(await dex.getAddress(), tokenIn);
    const balBefore = await ethers.provider.getBalance(user1.address);
    const tx = await dex.connect(user1).swapTokenForETH(tokenIn, 0);
    const receipt = await tx.wait();
    const gasUsed = receipt.gasUsed * receipt.gasPrice;
    const balAfter = await ethers.provider.getBalance(user1.address);

    assert.equal(balAfter - balBefore + gasUsed, expectedEth);
  });

  it("slippage-защита: revert если minETHOut слишком высокий", async function () {
    const tokenIn = toWei(100);
    await token.connect(user1).approve(await dex.getAddress(), tokenIn);
    try {
      await dex.connect(user1).swapTokenForETH(tokenIn, ethers.parseEther("10"));
      assert.fail("Should have reverted");
    } catch (e) {
      assert.ok(e.message.includes("Slippage"), `Got: ${e.message}`);
    }
  });
});

// ── constant product invariant ─────────────────────────────────────────────────

describe("constant product invariant", async function () {
  before(async () => { await deploy(); await seedPool(); });

  it("k = x*y не уменьшается после свопа", async function () {
    const [e0, t0] = await dex.getReserves();
    const k0 = e0 * t0;

    await dex.connect(user1).swapETHForToken(0, {
      value: ethers.parseEther("1.0"),
    });

    const [e1, t1] = await dex.getReserves();
    const k1 = e1 * t1;

    assert.ok(k1 >= k0, `k decreased: ${k0} -> ${k1}`);
  });
});
