import React, { useState } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getAuth, sendPasswordResetEmail } from '@react-native-firebase/auth';
import { TopBar } from '../../components';

const ChangePassword = () => {
    const navigation = useNavigation();
    const [email, setEmail] = useState('');

    const handleResetPassword = async () => {
        if (!email.trim()) {
            Alert.alert('Lupa Password', 'Silakan masukkan email Anda terlebih dahulu.');
            return;
        }
        try {
            await sendPasswordResetEmail(getAuth(), email.trim());
            Alert.alert(
                'Email Terkirim',
                'Link reset password telah dikirim ke email Anda. Silakan cek inbox atau folder spam.',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
        } catch (error) {
            Alert.alert('Error', error.message);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.container}
        >
            <TopBar onBackPress={() => navigation.goBack()} />
            <View style={styles.inner}>
                <Text style={styles.title}>Lupa Password</Text>
                <Text style={styles.subtitle}>
                    Masukkan email yang terdaftar, kami akan mengirimkan link untuk reset password.
                </Text>

                <TextInput
                    style={styles.input}
                    placeholder="Email"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor={"#256196"}
                />

                <TouchableOpacity style={styles.button} onPress={handleResetPassword}>
                    <Text style={styles.buttonText}>Kirim Link Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.linkText}>Kembali ke Login</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#DFE8ED',
    },
    inner: {
        padding: 23,
        flex: 1,
        justifyContent: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: '600',
        marginBottom: 12,
        color: '#256196',
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 30,
        lineHeight: 20,
    },
    input: {
        height: 50,
        borderColor: '#DFE8ED',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        marginBottom: 20,
        fontSize: 16,
        backgroundColor: '#ffffff',
        paddingLeft: 20,
    },
    button: {
        backgroundColor: '#256196',
        height: 50,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    linkText: {
        color: '#256196',
        textAlign: 'center',
        marginTop: 20,
    },
});

export default ChangePassword;
