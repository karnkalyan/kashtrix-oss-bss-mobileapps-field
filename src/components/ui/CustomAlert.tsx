import React from 'react';
import { StyleSheet, Text, View, Modal, TouchableWithoutFeedback } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { Button } from './Button';

interface CustomAlertButton {
  text: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'tertiary';
}

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  buttons?: CustomAlertButton[];
  onClose: () => void;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  title,
  message,
  buttons,
  onClose,
}) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const alertButtons = buttons || [{ text: 'OK', onPress: onClose, variant: 'primary' }];

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.alertContainer, theme.shadows.premium]}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.message}>{message}</Text>

              <View style={styles.buttonsContainer}>
                {alertButtons.map((btn, index) => (
                  <Button
                    key={index}
                    title={btn.text}
                    onPress={() => {
                      btn.onPress();
                    }}
                    variant={btn.variant || 'primary'}
                    style={[
                      styles.button,
                      alertButtons.length > 1 && styles.buttonHalf,
                    ]}
                    textStyle={styles.buttonText}
                  />
                ))}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: theme.isDark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(25, 28, 30, 0.4)', // Dim background
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.containerPadding,
  },
  alertContainer: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xxl,
    padding: 24,
    borderWidth: 1,
    borderColor: theme.isDark ? theme.colors.outlineVariant : 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
  },
  title: {
    ...theme.typography.titleMd,
    color: theme.colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  message: {
    ...theme.typography.bodySm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonsContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    justifyContent: 'center',
  },
  button: {
    flex: 1,
    height: 48,
  },
  buttonHalf: {
    flex: 0.5,
  },
  buttonText: {
    fontSize: 14,
  },
});
