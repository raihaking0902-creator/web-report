"use strict";

const express = require("express");
const path = require("path");

// 3つのアプリで共通する画面とCRUD処理を使用する。
// データはサーバのメモリ内の配列に保存する。
function createApp() {
    const app = express();
    app.set("view engine", "ejs");
    app.set("views", path.join(__dirname, "views"));
    app.use(express.urlencoded({ extended: true }));
    app.use("/public", express.static(path.join(__dirname, "public")));
    app.use((req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    });

    // 初期データは説明用の架空の情報である。
    const players = [
        { id: 1, name: "山田 太郎", team: "青空FC", position: "FW", number: 9 },
        { id: 2, name: "佐藤 次郎", team: "みなとSC", position: "MF", number: 8 },
        { id: 3, name: "鈴木 三郎", team: "青空FC", position: "DF", number: 4 }
    ];
    const games = [
        { id: 1, title: "スターアドベンチャー", platform: "Nintendo Switch", genre: "アクション", status: "プレイ中" },
        { id: 2, title: "ミッドナイトパズル", platform: "PC", genre: "パズル", status: "未プレイ" },
        { id: 3, title: "スカイレーサー", platform: "PlayStation 5", genre: "レース", status: "クリア済み" }
    ];
    const assignments = [
        { id: 1, subject: "Webプログラミング", title: "レポート課題", deadline: "2027-01-15", status: "作業中" },
        { id: 2, subject: "データサイエンス", title: "演習問題", deadline: "2027-01-18", status: "未着手" },
        { id: 3, subject: "英語", title: "英作文課題", deadline: "2027-01-20", status: "提出済み" }
    ];

    // 入力項目・一覧の項目・タイトルをシステムごとに定義する。
    const systems = [
        {
            key: "players", label: "サッカー選手管理", short: "選手", nameKey: "name",
            description: "選手の所属チーム、ポジション、背番号を整理する。",
            data: players,
            listKeys: ["name", "team", "position"],
            fields: [
                { key: "name", label: "選手名", type: "text", max: 100, placeholder: "例：山田 太郎" },
                { key: "team", label: "所属チーム", type: "text", max: 100, placeholder: "例：青空FC" },
                { key: "position", label: "ポジション", type: "select", options: ["GK", "DF", "MF", "FW"] },
                { key: "number", label: "背番号", type: "number", min: 1, max: 99, placeholder: "1〜99" }
            ]
        },
        {
            key: "games", label: "ゲームソフト管理", short: "ゲーム", nameKey: "title",
            description: "所有しているゲームとプレイ状況を記録する。",
            data: games,
            listKeys: ["title", "platform", "status"],
            fields: [
                { key: "title", label: "タイトル", type: "text", max: 100, placeholder: "例：スターアドベンチャー" },
                { key: "platform", label: "対応機種", type: "text", max: 100, placeholder: "例：Nintendo Switch" },
                { key: "genre", label: "ジャンル", type: "text", max: 100, placeholder: "例：アクション" },
                { key: "status", label: "プレイ状況", type: "select", options: ["未プレイ", "プレイ中", "クリア済み"] }
            ]
        },
        {
            key: "assignments", label: "大学課題管理", short: "課題", nameKey: "title",
            description: "科目ごとの課題、提出期限と進捗を確認する。",
            data: assignments,
            listKeys: ["subject", "title", "deadline", "status"],
            fields: [
                { key: "subject", label: "科目名", type: "text", max: 100, placeholder: "例：Webプログラミング" },
                { key: "title", label: "課題名", type: "text", max: 100, placeholder: "例：レポート課題" },
                { key: "deadline", label: "提出期限", type: "date" },
                { key: "status", label: "進捗状況", type: "select", options: ["未着手", "作業中", "提出済み"] }
            ]
        }
    ];

    resSetup();
    function resSetup() {
        app.use((req, res, next) => {
            res.locals.systems = systems;
            res.locals.system = null;
            next();
        });
    }

    app.get("/", (req, res) => {
        res.render("index", { pageTitle: "Webアプリ管理システム" });
    });

    // 入力値を検証し、型をそろえる。
    function validate(fields, body) {
        const values = {};
        const input = {};
        const errors = {};
        for (const field of fields) {
            const raw = typeof body[field.key] === "string" ? body[field.key].trim() : "";
            input[field.key] = raw;
            if (!raw) {
                errors[field.key] = field.label + "を入力してください。";
                continue;
            }
            if (field.type === "number") {
                const n = Number(raw);
                if (!/^\d+$/.test(raw) || !Number.isInteger(n) || n < field.min || n > field.max) {
                    errors[field.key] = field.label + "は" + field.min + "〜" + field.max + "の整数で入力してください。";
                } else {
                    values[field.key] = n;
                }
            } else if (field.type === "select") {
                if (!field.options.includes(raw)) {
                    errors[field.key] = field.label + "を選択してください。";
                } else {
                    values[field.key] = raw;
                }
            } else if (field.type === "date") {
                const date = new Date(raw + "T00:00:00Z");
                if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || raw.startsWith("0000-") || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
                    errors[field.key] = "正しい日付を入力してください。";
                } else {
                    values[field.key] = raw;
                }
            } else if (raw.length > field.max) {
                errors[field.key] = field.label + "は" + field.max + "文字以内で入力してください。";
            } else {
                values[field.key] = raw;
            }
        }
        return { values, input, errors };
    }

    // URLのIDを正の整数として検証してから、配列内の該当データを探す。
    function findIndex(data, rawId) {
        if (!/^[1-9]\d*$/.test(rawId)) return -1;
        const id = Number(rawId);
        if (!Number.isSafeInteger(id)) return -1;
        return data.findIndex(row => row.id === id);
    }

    function notFound(res, system) {
        return res.status(404).render("error", {
            pageTitle: "データが見つかりません",
            system, message: "指定されたデータは存在しないか、既に削除されています。",
            back: "/" + system.key
        });
    }

    // 全システムで同じリソース名の規則を使う。
    function registerSystem(system) {
        const base = "/" + system.key;
        const data = system.data;
        let nextId = Math.max(0, ...data.map(row => row.id)) + 1;

        function list(req, res) {
            res.render("list", {
                pageTitle: system.label, system,
                rows: data
            });
        }

        function form(res, edit, row, values, errors, status = 200) {
            res.status(status).render("form", {
                pageTitle: edit ? system.short + "の編集" : system.short + "の新規登録",
                system, edit, row, values, errors,
                action: edit ? base + "/update/" + row.id : base,
                back: edit ? base + "/" + row.id : base
            });
        }

        // Read：一覧
        app.get(base, list);

        // Create：登録フォーム（/:id より先に登録する）
        app.get(base + "/create", (req, res) => {
            form(res, false, null, {}, {});
        });

        // Create：リクエストボディを検証して配列へ追加
        app.post(base, (req, res) => {
            const result = validate(system.fields, req.body || {});
            if (Object.keys(result.errors).length) {
                return form(res, false, null, result.input, result.errors, 400);
            }
            data.push({ id: nextId++, ...result.values });
            res.redirect(base);
        });

        // Update：編集画面
        app.get(base + "/edit/:id", (req, res) => {
            const index = findIndex(data, req.params.id);
            if (index === -1) return notFound(res, system);
            const row = data[index];
            form(res, true, row, row, {});
        });

        // Update：対象のIDを維持して情報を更新
        app.post(base + "/update/:id", (req, res) => {
            const index = findIndex(data, req.params.id);
            if (index === -1) return notFound(res, system);
            const row = data[index];
            const result = validate(system.fields, req.body || {});
            if (Object.keys(result.errors).length) {
                return form(res, true, row, result.input, result.errors, 400);
            }
            data[index] = { id: row.id, ...result.values };
            res.redirect(base);
        });

        // Delete：確認画面（このGETではデータを削除しない）
        app.get(base + "/delete/:id", (req, res) => {
            const index = findIndex(data, req.params.id);
            if (index === -1) return notFound(res, system);
            res.render("delete", {
                pageTitle: system.short + "の削除確認", system,
                row: data[index], base
            });
        });

        // Delete：POSTを受けたときだけ該当する1件を削除
        app.post(base + "/delete/:id", (req, res) => {
            const index = findIndex(data, req.params.id);
            if (index === -1) return notFound(res, system);
            data.splice(index, 1);
            res.redirect(base);
        });

        // Read：詳細
        app.get(base + "/:id", (req, res) => {
            const index = findIndex(data, req.params.id);
            if (index === -1) return notFound(res, system);
            res.render("detail", {
                pageTitle: system.short + "の詳細", system,
                row: data[index], base
            });
        });
    }

    for (const system of systems) registerSystem(system);

    // 未定義URL
    app.use((req, res) => {
        res.status(404).render("error", {
            pageTitle: "ページが見つかりません",
            message: "URLを確認してください。", back: "/"
        });
    });
    return app;
}

// インポート時には起動しない（動作確認用テストで再利用する）。
if (require.main === module) {
    const port = Number(process.env.PORT || 8080);
    createApp().listen(port, "127.0.0.1", () => {
        console.log("Server running: http://localhost:" + port + "/");
    });
}

module.exports = { createApp };
