(function() {
    "use strict";

    const vendetta = window.vendetta;
    if (!vendetta) {
        console.error("[ProfileImpersonator] Vendetta API not available");
        return;
    }

    const { findByProps, findByStoreName } = vendetta.metro;
    const { after, instead } = vendetta.patcher;
    const storage = vendetta.plugin.storage;

    const SETTINGS_KEY = "profileImpersonatorSettings";

    let patches = [];
    let settings = {
        chatId: "",
        impersonateId: ""
    };

    async function loadSettings() {
        try {
            const stored = await storage.get(SETTINGS_KEY);
            if (stored) {
                settings = JSON.parse(stored);
            }
        } catch (e) {
            console.error("[ProfileImpersonator] Failed to load settings:", e);
        }
    }

    async function saveSettings(chatId, impersonateId) {
        settings.chatId = (chatId || "").trim();
        settings.impersonateId = (impersonateId || "").trim();
        
        try {
            await storage.set(SETTINGS_KEY, JSON.stringify(settings));
            console.log("[ProfileImpersonator] Settings saved");
            return true;
        } catch (e) {
            console.error("[ProfileImpersonator] Failed to save settings:", e);
            return false;
        }
    }

    async function fetchProfile(userId) {
        if (!userId || userId.trim() === "") {
            return null;
        }

        try {
            const url = `https://discord.com/api/v9/users/${userId.trim()}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log("[ProfileImpersonator] Fetched profile:", data.username);
            return data;
        } catch (e) {
            console.error("[ProfileImpersonator] Fetch error:", e);
            return null;
        }
    }

    function getAvatarUrl(profile) {
        if (!profile || !profile.avatar) return null;
        const ext = profile.avatar.startsWith("a_") ? "gif" : "png";
        return `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.${ext}?size=128`;
    }

    function getBannerUrl(profile) {
        if (!profile || !profile.banner) return null;
        return `https://cdn.discordapp.com/banners/${profile.id}/${profile.banner}?size=600`;
    }

    function getDisplayName(profile) {
        if (!profile) return "Unknown";
        return profile.global_name || profile.username || "Unknown";
    }

    const Plugin = {
        onLoad: async () => {
            await loadSettings();
            
            const UserStore = findByStoreName("UserStore");
            
            if (!UserStore) {
                console.error("[ProfileImpersonator] Could not find UserStore");
                return;
            }

            patches.push(
                after("getUser", UserStore, (_, user) => {
                    if (!user || !settings.impersonateId) return;
                    
                    const currentUserId = UserStore.getCurrentUser()?.id;
                    const targetChatId = settings.chatId;
                    
                    if (user.id === currentUserId) return;
                    
                    if (targetChatId && user.id === targetChatId) {
                        fetchProfile(settings.impersonateId).then(impersonatedProfile => {
                            if (impersonatedProfile) {
                                user.username = getDisplayName(impersonatedProfile);
                                user.global_name = getDisplayName(impersonatedProfile);
                                user.avatar = getAvatarUrl(impersonatedProfile);
                                user.banner = getBannerUrl(impersonatedProfile);
                                console.log("[ProfileImpersonator] Applied profile to user:", user.username);
                            }
                        });
                    }
                })
            );

            console.log("[ProfileImpersonator] Plugin loaded");
        },

        onUnload: () => {
            patches.forEach(unpatch => unpatch());
            patches = [];
            console.log("[ProfileImpersonator] Plugin unloaded");
        },

        settings: {
            render: () => {
                const React = window.React;
                const ReactNative = window.ReactNative;
                
                if (!React || !ReactNative) {
                    console.error("[ProfileImpersonator] React or ReactNative not available");
                    return null;
                }

                const { useState, useEffect } = React;
                const { View, Text, TextInput, Button, StyleSheet, ScrollView, Alert } = ReactNative;

                function SettingsPanel() {
                    const [chatId, setChatId] = useState(settings.chatId);
                    const [impersonateId, setImpersonateId] = useState(settings.impersonateId);
                    const [loading, setLoading] = useState(false);

                    useEffect(() => {
                        setChatId(settings.chatId);
                        setImpersonateId(settings.impersonateId);
                    }, []);

                    const handleSave = async () => {
                        if (!chatId.trim() || !impersonateId.trim()) {
                            Alert.alert("Error", "Please fill in both fields");
                            return;
                        }

                        setLoading(true);
                        try {
                            await saveSettings(chatId, impersonateId);
                            Alert.alert("Success", "Settings saved successfully");
                        } catch (e) {
                            Alert.alert("Error", "Failed to save settings: " + e.message);
                        } finally {
                            setLoading(false);
                        }
                    };

                    const handleTest = async () => {
                        if (!impersonateId.trim()) {
                            Alert.alert("Error", "Please enter an impersonate ID");
                            return;
                        }

                        setLoading(true);
                        try {
                            const profile = await fetchProfile(impersonateId);
                            if (profile) {
                                Alert.alert(
                                    "Success",
                                    `Fetched profile: ${getDisplayName(profile)}\nUsername: ${profile.username}\nAvatar: ${profile.avatar ? "Yes" : "No"}\nBanner: ${profile.banner ? "Yes" : "No"}`
                                );
                            } else {
                                Alert.alert("Error", "Failed to fetch profile");
                            }
                        } catch (e) {
                            Alert.alert("Error", "Test failed: " + e.message);
                        } finally {
                            setLoading(false);
                        }
                    };

                    const styles = StyleSheet.create({
                        container: {
                            flex: 1,
                            padding: 20,
                            backgroundColor: "#2f3136"
                        },
                        title: {
                            fontSize: 24,
                            fontWeight: "bold",
                            color: "#ffffff",
                            marginBottom: 20
                        },
                        label: {
                            fontSize: 16,
                            fontWeight: "600",
                            color: "#ffffff",
                            marginBottom: 8,
                            marginTop: 12
                        },
                        input: {
                            backgroundColor: "#40444b",
                            color: "#ffffff",
                            padding: 12,
                            borderRadius: 4,
                            marginBottom: 16,
                            fontSize: 16
                        },
                        buttonContainer: {
                            flexDirection: "row",
                            marginTop: 20,
                            marginBottom: 20
                        },
                        buttonSpacer: {
                            width: 12
                        },
                        helpText: {
                            fontSize: 14,
                            color: "#b9bbbe",
                            marginTop: 10,
                            fontStyle: "italic"
                        }
                    });

                    return React.createElement(
                        ScrollView,
                        { style: styles.container },
                        React.createElement(Text, { style: styles.title }, "Profile Impersonator"),
                        
                        React.createElement(Text, { style: styles.label }, "Chat with (Discord ID):"),
                        React.createElement(TextInput, {
                            style: styles.input,
                            placeholder: "123456789012345678",
                            value: chatId,
                            onChangeText: setChatId,
                            editable: !loading,
                            autoCapitalize: "none",
                            autoCorrect: false
                        }),
                        
                        React.createElement(Text, { style: styles.label }, "Impersonate as (Discord ID):"),
                        React.createElement(TextInput, {
                            style: styles.input,
                            placeholder: "987654321098765432",
                            value: impersonateId,
                            onChangeText: setImpersonateId,
                            editable: !loading,
                            autoCapitalize: "none",
                            autoCorrect: false
                        }),
                        
                        React.createElement(
                            View,
                            { style: styles.buttonContainer },
                            React.createElement(Button, {
                                title: loading ? "Loading..." : "Save",
                                onPress: handleSave,
                                color: "#5865F2",
                                disabled: loading
                            }),
                            React.createElement(View, { style: styles.buttonSpacer }),
                            React.createElement(Button, {
                                title: loading ? "Loading..." : "Test",
                                onPress: handleTest,
                                color: "#57F287",
                                disabled: loading
                            })
                        ),
                        
                        React.createElement(Text, { style: styles.helpText },
                            "Enable Developer Mode in Discord Settings to copy user IDs."
                        )
                    );
                }

                return React.createElement(SettingsPanel);
            }
        }
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = Plugin;
    } else {
        window.ProfileImpersonator = Plugin;
    }
})();