/**
 * @name ProfileImpersonator
 * @author Alex
 * @version 1.0.0
 * @description Impersonate a Discord profile when chatting with a specific user
 * @website https://github.com/adfasdfasdfasdf39-wq/hahaxd123
 */

module.exports = class ProfileImpersonator {
    static settingsKey = "profileImpersonatorSettings";

    constructor() {
        this.settings = BdApi.loadData(ProfileImpersonator.settingsKey, "settings") || {
            chatId: "",
            impersonateId: ""
        };
        this.observer = null;
        this.currentChatId = null;
        this.originalProfile = null;
    }

    start() {
        this.injectStyles();
        this.startObserver();
        BdApi.showToast("ProfileImpersonator loaded", { type: "success" });
    }

    stop() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        this.removeStyles();
    }

    getSettingsPanel() {
        const panel = document.createElement("div");
        panel.style.padding = "20px";

        const title = document.createElement("h1");
        title.textContent = "Profile Impersonator";
        title.style.marginBottom = "20px";
        panel.appendChild(title);

        const chatIdLabel = document.createElement("label");
        chatIdLabel.textContent = "Chat with (Discord ID):";
        chatIdLabel.style.display = "block";
        chatIdLabel.style.marginBottom = "5px";
        chatIdLabel.style.fontWeight = "bold";
        panel.appendChild(chatIdLabel);

        const chatIdInput = document.createElement("input");
        chatIdInput.type = "text";
        chatIdInput.placeholder = "123456789012345678";
        chatIdInput.value = this.settings.chatId;
        chatIdInput.style.width = "100%";
        chatIdInput.style.padding = "8px";
        chatIdInput.style.marginBottom = "20px";
        chatIdInput.style.borderRadius = "4px";
        chatIdInput.style.border = "1px solid #ccc";
        panel.appendChild(chatIdInput);

        const impersonateLabel = document.createElement("label");
        impersonateLabel.textContent = "Impersonate as (Discord ID):";
        impersonateLabel.style.display = "block";
        impersonateLabel.style.marginBottom = "5px";
        impersonateLabel.style.fontWeight = "bold";
        panel.appendChild(impersonateLabel);

        const impersonateInput = document.createElement("input");
        impersonateInput.type = "text";
        impersonateInput.placeholder = "987654321098765432";
        impersonateInput.value = this.settings.impersonateId;
        impersonateInput.style.width = "100%";
        impersonateInput.style.padding = "8px";
        impersonateInput.style.marginBottom = "20px";
        impersonateInput.style.borderRadius = "4px";
        impersonateInput.style.border = "1px solid #ccc";
        panel.appendChild(impersonateInput);

        const saveBtn = document.createElement("button");
        saveBtn.textContent = "Save";
        saveBtn.style.padding = "10px 20px";
        saveBtn.style.borderRadius = "4px";
        saveBtn.style.border = "none";
        saveBtn.style.backgroundColor = "#5865F2";
        saveBtn.style.color = "white";
        saveBtn.style.cursor = "pointer";
        saveBtn.style.marginRight = "10px";
        panel.appendChild(saveBtn);

        const testBtn = document.createElement("button");
        testBtn.textContent = "Test";
        testBtn.style.padding = "10px 20px";
        testBtn.style.borderRadius = "4px";
        testBtn.style.border = "none";
        testBtn.style.backgroundColor = "#57F287";
        testBtn.style.color = "white";
        testBtn.style.cursor = "pointer";
        panel.appendChild(testBtn);

        saveBtn.onclick = () => {
            this.settings.chatId = chatIdInput.value.trim();
            this.settings.impersonateId = impersonateInput.value.trim();
            BdApi.saveData(ProfileImpersonator.settingsKey, "settings", this.settings);
            BdApi.showToast("Settings saved", { type: "success" });
            this.startObserver();
        };

        testBtn.onclick = async () => {
            const chatId = chatIdInput.value.trim();
            const impersonateId = impersonateInput.value.trim();
            if (!chatId || !impersonateId) {
                BdApi.showToast("Fill in both fields", { type: "error" });
                return;
            }
            const profile = await this.fetchProfile(impersonateId);
            if (profile) {
                this.applyProfile(profile);
                BdApi.showToast("Profile applied", { type: "success" });
            } else {
                BdApi.showToast("Failed to fetch profile", { type: "error" });
            }
        };

        return panel;
    }

    async fetchProfile(userId) {
        try {
            const response = await fetch(`https://discord.com/api/v9/users/${userId}`, {
                headers: {
                    "Authorization": `Bot ${BdApi.Data.getToken()}`
                }
            });
            if (!response.ok) throw new Error("Failed to fetch");
            return await response.json();
        } catch (e) {
            console.error("ProfileImpersonator fetch error:", e);
            return null;
        }
    }

    applyProfile(profile) {
        const style = document.createElement("style");
        style.id = "profile-impersonator-styles";

        let css = "";

        if (profile.avatar) {
            const ext = profile.avatar.startsWith("a_") ? "gif" : "png";
            const avatarUrl = `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.${ext}?size=128`;
            css += `
                .avatarWrapper-eQ-JKn img,
                .avatar-3uk_u- img,
                .wrapper-3Un6-K img {
                    content: url("${avatarUrl}") !important;
                }
            `;
        }

        if (profile.banner) {
            const bannerUrl = `https://cdn.discordapp.com/banners/${profile.id}/${profile.banner}?size=600`;
            css += `
                .bannerImage-1jOky- {
                    background-image: url("${bannerUrl}") !important;
                }
            `;
        }

        const styleSheet = document.getElementById("profile-impersonator-dynamic");
        if (styleSheet) styleSheet.remove();

        style.id = "profile-impersonator-dynamic";
        style.textContent = css;
        document.head.appendChild(style);

        this.updateMemberList(profile);
        this.updateChatHeader(profile);
    }

    updateMemberList(profile) {
        const memberElements = document.querySelectorAll('[class*="member"]');
        memberElements.forEach(el => {
            const nameEl = el.querySelector('[class*="name"]');
            if (nameEl) {
                const displayName = profile.global_name || profile.username;
                if (profile.global_name) {
                    nameEl.textContent = displayName;
                }
            }
        });
    }

    updateChatHeader(profile) {
        const headerName = document.querySelector('[class*="chatHeader"] [class*="name"]');
        if (headerName) {
            const displayName = profile.global_name || profile.username;
            headerName.textContent = displayName;
        }
    }

    startObserver() {
        if (this.observer) this.observer.disconnect();

        this.observer = new MutationObserver(() => {
            const chatId = this.getCurrentChatId();
            if (chatId && chatId === this.settings.chatId) {
                this.fetchProfile(this.settings.impersonateId).then(profile => {
                    if (profile) this.applyProfile(profile);
                });
            }
        });

        this.observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    getCurrentChatId() {
        const url = window.location.pathname;
        const match = url.match(/\/channels\/(\d+)\/(\d+)/);
        if (match) return match[2];

        const chatElements = document.querySelectorAll('[class*="chatTarget"]');
        if (chatElements.length > 0) {
            const id = chatElements[0].getAttribute("data-channel-id");
            if (id) return id;
        }

        return null;
    }

    injectStyles() {
        const style = document.createElement("style");
        style.id = "profile-impersonator-base";
        style.textContent = `
            .profile-impersonator-active {
                border: 2px solid #5865F2 !important;
            }
        `;
        document.head.appendChild(style);
    }

    removeStyles() {
        const styles = document.querySelectorAll('[id^="profile-impersonator"]');
        styles.forEach(s => s.remove());
    }
}