import React, { createContext, useState, useContext } from 'react';
import { CustomAlert } from './CustomAlert';

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
  variant?: 'primary' | 'secondary' | 'tertiary';
}

interface AlertContextType {
  showAlert: (title: string, message: string, buttons?: AlertButton[]) => void;
  hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [buttons, setButtons] = useState<AlertButton[]>([]);

  const showAlert = (alertTitle: string, alertMessage: string, alertButtons?: AlertButton[]) => {
    setTitle(alertTitle);
    setMessage(alertMessage);
    setButtons(alertButtons || []);
    setVisible(true);
  };

  const hideAlert = () => {
    setVisible(false);
  };

  const mappedButtons = buttons.map((btn) => {
    let variant: 'primary' | 'secondary' | 'tertiary' = btn.variant || 'primary';
    if (!btn.variant && btn.style) {
      if (btn.style === 'cancel') {
        variant = 'secondary';
      } else if (btn.style === 'destructive') {
        variant = 'tertiary';
      }
    }
    return {
      text: btn.text,
      variant,
      onPress: () => {
        hideAlert();
        if (btn.onPress) btn.onPress();
      },
    };
  });

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}
      <CustomAlert
        visible={visible}
        title={title}
        message={message}
        buttons={mappedButtons.length > 0 ? mappedButtons : undefined}
        onClose={hideAlert}
      />
    </AlertContext.Provider>
  );
};
