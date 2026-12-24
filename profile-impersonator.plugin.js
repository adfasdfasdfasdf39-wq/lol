const React = require('react');
const { useState, useEffect, useCallback } = React;
const { View, Text, TextInput, Button, StyleSheet, ScrollView, Alert } = require('react-native');
const AsyncStorage = require('@react-native-async-storage/async-storage').default;

const STORAGE_KEY = '@ProfileImpersonator_settings';

class ProfileImpersonator {
    constructor() {
        this.settings = {
            chatId: "",
            impersonateId: ""
        };
        this.initialized = false;
    }

    async start() {
        await this.loadSettings();
        this.initialized = true;
        console.log("[ProfileImpersonator] Plugin started");
    }

    async stop() {
        console.log("[ProfileImpersonator] Plugin stopped");
    }

    async loadSettings() {
        try {
            const stored = await AsyncStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.settings = JSON.parse(stored);
            }
        } catch (e) {
            console.error("[ProfileImpersonator] Failed to load settings:", e);
        }
    }

    async saveSettings(chatId, impersonateId) {
        this.settings.chatId = chatId.trim();
        this.settings.impersonateId = impersonateId.trim();
        
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
            console.log("[ProfileImpersonator] Settings saved");
        } catch (e) {
            console.error("[ProfileImpersonator] Failed to save settings:", e);
            throw e;
        }
    }

    getSettingsPanel() {
        return ProfileImpersonatorSettings;
    }

    async fetchProfile(userId) {
        try {
            const response = await fetch(`https://discord.com/api/v9/users/${userId}`);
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

    applyProfileToChat(profile, chatComponent) {
        if (!profile || !chatComponent) return;

        const displayName = profile.global_name || profile.username;
        const avatarUrl = profile.avatar 
            ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.${profile.avatar.startsWith('a_') ? 'gif' : 'png'}?size=128`
            : null;

        chatComponent.setState({
            impersonatedProfile: {
                id: profile.id,
                displayName: displayName,
                avatarUrl: avatarUrl,
                username: profile.username
            }
        });

        console.log("[ProfileImpersonator] Applied profile to chat:", displayName);
    }

    shouldApplyProfile(chatId) {
        return this.settings.chatId && chatId === this.settings.chatId;
    }

    getImpersonateId() {
        return this.settings.impersonateId;
    }
}

function ProfileImpersonatorSettings(props) {
    const plugin = props.plugin;
    const [chatId, setChatId] = useState(plugin.settings.chatId);
    const [impersonateId, setImpersonateId] = useState(plugin.settings.impersonateId);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setChatId(plugin.settings.chatId);
        setImpersonateId(plugin.settings.impersonateId);
    }, [plugin]);

    const handleSave = useCallback(async () => {
        if (!chatId.trim() || !impersonateId.trim()) {
            Alert.alert("Error", "Please fill in both fields");
            return;
        }

        setLoading(true);
        try {
            await plugin.saveSettings(chatId, impersonateId);
            Alert.alert("Success", "Settings saved successfully");
        } catch (e) {
            Alert.alert("Error", "Failed to save settings: " + e.message);
        } finally {
            setLoading(false);
        }
    }, [chatId, impersonateId, plugin]);

    const handleTest = useCallback(async () => {
        if (!impersonateId.trim()) {
            Alert.alert("Error", "Please enter an impersonate ID");
            return;
        }

        setLoading(true);
        try {
            const profile = await plugin.fetchProfile(impersonateId);
            if (profile) {
                Alert.alert(
                    "Success", 
                    `Fetched profile: ${profile.global_name || profile.username}\nAvatar: ${profile.avatar ? 'Yes' : 'No'}\nBanner: ${profile.banner ? 'Yes' : 'No'}`
                );
            } else {
                Alert.alert("Error", "Failed to fetch profile");
            }
        } catch (e) {
            Alert.alert("Error", "Test failed: " + e.message);
        } finally {
            setLoading(false);
        }
    }, [impersonateId, plugin]);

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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#2f3136'
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 20
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: 8,
        marginTop: 12
    },
    input: {
        backgroundColor: '#40444b',
        color: '#ffffff',
        padding: 12,
        borderRadius: 4,
        marginBottom: 16,
        fontSize: 16
    },
    buttonContainer: {
        flexDirection: 'row',
        marginTop: 20,
        marginBottom: 20
    },
    buttonSpacer: {
        width: 12
    },
    helpText: {
        fontSize: 14,
        color: '#b9bbbe',
        marginTop: 10,
        fontStyle: 'italic'
    }
});

module.exports = ProfileImpersonator;