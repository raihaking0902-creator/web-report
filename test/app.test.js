"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../app5.js");

// 毎回初期データからサーバを起動し、HTTPで動作を確認する。
async function withServer(callback) {
    const server = createApp().listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    const base = "http://127.0.0.1:" + server.address().port;
    try {
        await callback(base);
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}
async function get(base, route) {
    const response = await fetch(base + route, { redirect: "manual" });
    return { status: response.status, html: await response.text() };
}
async function post(base, route, fields) {
    const response = await fetch(base + route, {
        method: "POST",
        body: new URLSearchParams(fields),
        redirect: "manual"
    });
    return { status: response.status, location: response.headers.get("location"), html: await response.text() };
}

const examples = [
    { key: "players", first: "山田 太郎", third: "鈴木 三郎", nameKey: "name", data: { name: "テスト選手", team: "テストFC", position: "GK", number: "12" }, update: { name: "更新済み選手", team: "青空FC", position: "DF", number: "3" }, invalid: { number: "100" } },
    { key: "games", first: "スターアドベンチャー", third: "スカイレーサー", nameKey: "title", data: { title: "テストゲーム", platform: "PC", genre: "パズル", status: "未プレイ" }, update: { title: "更新済みゲーム", platform: "PC", genre: "パズル", status: "クリア済み" }, invalid: { status: "不正な値" } },
    { key: "assignments", first: "レポート課題", third: "英作文課題", nameKey: "title", data: { subject: "情報工学", title: "テスト課題", deadline: "2027-01-18", status: "作業中" }, update: { subject: "情報工学", title: "更新済み課題", deadline: "2027-02-28", status: "提出済み" }, invalid: { deadline: "2027-02-30" } }
];

test("トップ画面、3システムへのリンク、CSS、存在しないURL", async () => {
    await withServer(async base => {
        const home = await get(base, "/");
        assert.equal(home.status, 200);
        for (const item of examples) assert.ok(home.html.includes('href="/' + item.key + '"'));
        assert.equal((await get(base, "/public/style.css")).status, 200);
        assert.equal((await get(base, "/unknown")).status, 404);
    });
});

for (const item of examples) {
    const route = "/" + item.key;
    test(item.key + ": 一覧・詳細・登録画面・編集画面", async () => {
        await withServer(async base => {
            const list = await get(base, route);
            assert.equal(list.status, 200);
            assert.ok(list.html.includes(item.first));
            const detail = await get(base, route + "/1");
            assert.equal(detail.status, 200);
            assert.ok(detail.html.includes(item.first));
            const create = await get(base, route + "/create");
            assert.equal(create.status, 200);
            assert.ok(create.html.includes('action="' + route + '"'));
            const edit = await get(base, route + "/edit/1");
            assert.equal(edit.status, 200);
            assert.ok(edit.html.includes(item.first));
        });
    });

    test(item.key + ": 追加・編集・削除・ID維持・削除後の再登録", async () => {
        await withServer(async base => {
            const created = await post(base, route, item.data);
            assert.equal(created.status, 302);
            assert.equal(created.location, route);
            assert.ok((await get(base, route + "/4")).html.includes(item.data[item.nameKey]));

            const updated = await post(base, route + "/update/4", item.update);
            assert.equal(updated.status, 302);
            assert.equal(updated.location, route);
            const detail = await get(base, route + "/4");
            assert.ok(detail.html.includes(item.update[item.nameKey]));
            assert.ok(!detail.html.includes(item.data[item.nameKey]));
            for (const value of Object.values(item.update)) assert.ok(detail.html.includes(value));

            // GETは確認表示のみ。戻る操作をしてもデータが残る。
            const confirm = await get(base, route + "/delete/2");
            assert.equal(confirm.status, 200);
            assert.ok(confirm.html.includes('href="' + route + '/2"'));
            assert.equal((await get(base, route + "/2")).status, 200);

            const deleted = await post(base, route + "/delete/2", {});
            assert.equal(deleted.status, 302);
            assert.equal(deleted.location, route);
            assert.equal((await get(base, route + "/2")).status, 404);
            assert.ok((await get(base, route + "/3")).html.includes(item.third));

            await post(base, route, item.data);
            assert.equal((await get(base, route + "/5")).status, 200);
            const list = await get(base, route);
            assert.ok(list.html.includes(item.update[item.nameKey]));
            assert.ok(list.html.includes(item.data[item.nameKey]));
        });
    });

    test(item.key + ": 必須項目・不正な値・不正なID・空一覧", async () => {
        await withServer(async base => {
            assert.equal((await post(base, route, {})).status, 400);
            assert.equal((await post(base, route, { ...item.data, [item.nameKey]: "   " })).status, 400);
            assert.equal((await post(base, route, { ...item.data, ...item.invalid })).status, 400);
            assert.equal((await post(base, route + "/update/1", { ...item.data, ...item.invalid })).status, 400);
            assert.ok((await get(base, route + "/1")).html.includes(item.first));
            assert.equal((await get(base, route + "/4")).status, 404);
            for (const id of ["99999", "-1", "abc", "01", "9007199254740992"]) {
                assert.equal((await get(base, route + "/" + id)).status, 404);
                assert.equal((await get(base, route + "/edit/" + id)).status, 404);
                assert.equal((await get(base, route + "/delete/" + id)).status, 404);
                assert.equal((await post(base, route + "/update/" + id, item.data)).status, 404);
                assert.equal((await post(base, route + "/delete/" + id, {})).status, 404);
            }
            assert.ok((await get(base, route + "/1")).html.includes(item.first));
            for (const id of [1, 2, 3]) await post(base, route + "/delete/" + id, {});
            const empty = await get(base, route);
            assert.equal(empty.status, 200);
            assert.ok(empty.html.includes("がいません"));
        });
    });
}

test("3システムのデータは独立している", async () => {
    await withServer(async base => {
        const gamesBefore = await get(base, "/games");
        const assignmentsBefore = await get(base, "/assignments");
        await post(base, "/players", examples[0].data);
        await post(base, "/players/delete/1", {});
        assert.equal((await get(base, "/games")).html, gamesBefore.html);
        assert.equal((await get(base, "/assignments")).html, assignmentsBefore.html);
    });
});

test("サーバ再起動相当の新規起動で初期データに戻る", async () => {
    await withServer(async base => {
        await post(base, "/players/delete/1", {});
        assert.equal((await get(base, "/players/1")).status, 404);
        await post(base, "/games", examples[1].data);
        assert.equal((await get(base, "/games/4")).status, 200);
    });
    await withServer(async base => {
        assert.equal((await get(base, "/players/1")).status, 200);
        assert.equal((await get(base, "/games/4")).status, 404);
    });
});

test("入力したHTMLタグがそのまま実行されない", async () => {
    await withServer(async base => {
        const values = { ...examples[0].data, name: "<script>alert(1)</script>" };
        assert.equal((await post(base, "/players", values)).status, 302);
        const detail = await get(base, "/players/4");
        assert.ok(detail.html.includes("&lt;script&gt;"));
        assert.ok(!detail.html.includes("<script>alert(1)</script>"));
    });
});
