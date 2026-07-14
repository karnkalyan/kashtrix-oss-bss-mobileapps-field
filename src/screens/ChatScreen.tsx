import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { TicketsStackParamList } from '../navigation/types';
import { Header } from '../components/layout/Header';
import { useAppTheme } from '../theme/ThemeProvider';
import { API_BASE_URL, apiRequest, getAccessToken } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../components/ui/AlertProvider';
import { StackScreenProps } from '@react-navigation/stack';

type ChatScreenProps = StackScreenProps<TicketsStackParamList, 'Chat'>;

type UserItem = { id: number; name?: string; email?: string; role?: { name?: string } | string | null };
type MessageItem = {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  createdAt: string;
  isRead?: boolean;
  sender?: UserItem;
  receiver?: UserItem;
};

function roleName(role: UserItem['role']) {
  return typeof role === 'string' ? role : role?.name || '';
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const insets = useSafeAreaInsets();
  const bottomTabHeight = useBottomTabBarHeight();
  const bottomBarOffset = Math.max(bottomTabHeight, Platform.OS === 'ios' ? 98 : 90);
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [staff, setStaff] = useState<UserItem[]>([]);
  const [receiver, setReceiver] = useState<UserItem | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const receiverRef = useRef<UserItem | null>(null);
  const listRef = useRef<FlatList<MessageItem> | null>(null);

  useEffect(() => {
    receiverRef.current = receiver;
  }, [receiver]);

  const getUserDisplayName = (item?: UserItem | null) => {
    return item?.name || item?.email || (item?.id ? `User ${item.id}` : 'Support');
  };

  const getOtherParticipant = useCallback((message: MessageItem) => {
    if (!user?.id) return null;
    return message.senderId === user.id ? message.receiver : message.sender;
  }, [user?.id]);

  const mergeChatUsers = useCallback((users: UserItem[], messageList: MessageItem[]) => {
    const map = new Map<number, UserItem>();
    users
      .filter((item) => item?.id && item.id !== user?.id)
      .forEach((item) => map.set(item.id, item));

    messageList.forEach((message) => {
      const other = getOtherParticipant(message);
      if (other?.id && other.id !== user?.id) {
        map.set(other.id, { ...map.get(other.id), ...other });
      }
    });

    return Array.from(map.values());
  }, [getOtherParticipant, user?.id]);

  const upsertMessage = useCallback((message: MessageItem) => {
    setMessages((prev) => {
      const exists = prev.some((item) => item.id === message.id);
      const next = exists
        ? prev.map((item) => (
          item.id === message.id
            ? { ...item, ...message, sender: message.sender || item.sender, receiver: message.receiver || item.receiver }
            : item
        ))
        : [...prev, message];
      return next.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    });
    const other = getOtherParticipant(message);
    if (other?.id && other.id !== user?.id) {
      setStaff((prev) => mergeChatUsers(prev, [message]));
      if (!receiverRef.current) {
        setReceiver(other);
      }
    }
  }, [getOtherParticipant, mergeChatUsers, user?.id]);

  const normalizeMessageList = (data: unknown) => {
    const list = Array.isArray(data) ? data : [];
    return list
      .filter((item: any) => item?.id && item?.senderId && item?.receiverId)
      .sort((a: MessageItem, b: MessageItem) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  };

  const loadChat = useCallback(async (options: { silent?: boolean } = {}) => {
    if (options.silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const [messageData, userData] = await Promise.all([
        apiRequest<MessageItem[]>('/messages'),
        apiRequest<UserItem[]>('/messages/recipients')
          .catch(() => apiRequest<UserItem[]>('/users'))
          .catch(() => []),
      ]);
      const normalizedMessages = normalizeMessageList(messageData);
      const users = Array.isArray(userData) ? userData : [];
      const supportUsers = users.filter((item) => {
        const name = roleName(item.role).toLowerCase();
        return item.id !== user?.id && (name.includes('support') || name.includes('admin') || name.includes('technician'));
      });

      const chatUsers = mergeChatUsers([...supportUsers, ...users], normalizedMessages);
      const currentReceiver = receiverRef.current;
      const latestConversationUser = [...normalizedMessages]
        .reverse()
        .map((message) => getOtherParticipant(message))
        .find((item): item is UserItem => Boolean(item?.id && item.id !== user?.id));
      const selected = currentReceiver && chatUsers.some((item) => item.id === currentReceiver.id)
        ? chatUsers.find((item) => item.id === currentReceiver.id) || currentReceiver
        : latestConversationUser || supportUsers[0] || chatUsers[0] || null;

      setStaff(chatUsers);
      setReceiver(selected);
      setMessages(normalizedMessages);
    } catch (error) {
      if (!options.silent) {
        showAlert('Chat Error', error instanceof Error ? error.message : 'Unable to load chat.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mergeChatUsers, showAlert, user?.id]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadChat({ silent: true });
    }, 12000);
    return () => clearInterval(timer);
  }, [loadChat]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !user?.id) return;

    const wsUrl = API_BASE_URL.replace(/^http/, 'ws').replace(/\/api\/?$/, '/ws');
    const WebSocketCtor = WebSocket as any;
    const socket: WebSocket = new WebSocketCtor(wsUrl, undefined, {
      headers: {
        Cookie: `access_token=${encodeURIComponent(token)}`,
        Authorization: `Bearer ${token}`,
      },
    });
    wsRef.current = socket;

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data));
        if (payload?.type !== 'chat.message' || !payload?.data) return;
        const message = payload.data as MessageItem;
        if (message.senderId === user.id || message.receiverId === user.id) {
          upsertMessage(message);
        }
      } catch {
        // Ignore malformed websocket frames; HTTP refresh remains the fallback.
      }
    };

    socket.onerror = () => {
      wsRef.current = null;
    };

    socket.onclose = () => {
      wsRef.current = null;
    };

    return () => {
      socket.close();
      if (wsRef.current === socket) wsRef.current = null;
    };
  }, [upsertMessage, user?.id]);

  const visibleMessages = useMemo(() => {
    if (!receiver || !user) return messages;
    return messages.filter((message) =>
      (message.senderId === user.id && message.receiverId === receiver.id) ||
      (message.senderId === receiver.id && message.receiverId === user.id)
    );
  }, [messages, receiver, user]);

  const conversations = useMemo(() => {
    if (!user?.id) return [];
    return staff.map((item) => {
      const thread = messages
        .filter((message) => (
          (message.senderId === user.id && message.receiverId === item.id) ||
          (message.senderId === item.id && message.receiverId === user.id)
        ))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      const lastMessage = thread[thread.length - 1] || null;
      const unreadCount = thread.filter((message) => message.senderId === item.id && message.receiverId === user.id && !message.isRead).length;
      return { user: item, lastMessage, unreadCount };
    }).sort((a, b) => {
      const aTime = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const bTime = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [messages, staff, user?.id]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content) return;

    setSending(true);
    try {
      const created = await apiRequest<MessageItem>('/messages', {
        method: 'POST',
        body: JSON.stringify({
          ...(receiver?.id ? { receiverId: receiver.id } : {}),
          content,
        }),
      });
      upsertMessage(created);
      const other = getOtherParticipant(created);
      if (other?.id && other.id !== user?.id) {
        setReceiver(other);
        receiverRef.current = other;
      }
      setInput('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (error) {
      showAlert('Send Failed', error instanceof Error ? error.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!receiver || !user) return;
    const unread = messages.filter((message) => (
      message.senderId === receiver.id &&
      message.receiverId === user.id &&
      !message.isRead
    ));
    unread.forEach((message) => {
      apiRequest(`/messages/${message.id}/read`, { method: 'PUT' })
        .then((updated) => upsertMessage(updated as MessageItem))
        .catch(() => undefined);
    });
  }, [messages, receiver, upsertMessage, user]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
    >
      <Header title="Chat Support" showBack={true} onBackPress={() => navigation.goBack()} />

      <View style={styles.supportHeader}>
        <View style={styles.supportAvatar}>
          <MaterialIcons name="support-agent" size={22} color={theme.colors.primary} />
        </View>
        <View style={styles.supportHeaderText}>
          <Text style={styles.supportTitle}>Support chat</Text>
          <Text style={styles.supportSubtitle} numberOfLines={1}>
            {receiver ? `Conversation with ${getUserDisplayName(receiver)}` : 'Send a message to support'}
          </Text>
        </View>
      </View>

      {conversations.length > 0 && (
        <View style={styles.agentStrip}>
          {conversations.map(({ user: item, lastMessage, unreadCount }) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.agentChip, receiver?.id === item.id && styles.agentChipActive]}
              onPress={() => setReceiver(item)}
            >
              <MaterialIcons name="support-agent" size={16} color={receiver?.id === item.id ? theme.colors.white : theme.colors.primary} />
              <View style={styles.agentChipBody}>
                <View style={styles.agentChipTitleRow}>
                  <Text style={[styles.agentChipText, receiver?.id === item.id && styles.agentChipTextActive]} numberOfLines={1}>
                    {getUserDisplayName(item)}
                  </Text>
                  {unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                    </View>
                  )}
                </View>
                {lastMessage && (
                  <Text style={[styles.agentPreview, receiver?.id === item.id && styles.agentPreviewActive]} numberOfLines={1}>
                    {lastMessage.senderId === user?.id ? 'You: ' : ''}{lastMessage.content}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.messagesPanel}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading chat...</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={visibleMessages}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadChat({ silent: true })} tintColor={theme.colors.primary} />}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isMine = item.senderId === user?.id;
              return (
                <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble]}>
                  <Text style={[styles.bubbleText, isMine ? styles.myText : styles.theirText]}>{item.content}</Text>
                  <View style={styles.messageMetaRow}>
                    <Text style={styles.timeText}>
                      {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    {isMine && (
                      <MaterialIcons name={item.isRead ? 'done-all' : 'done'} size={13} color={item.isRead ? theme.colors.primary : theme.colors.outline} />
                    )}
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <MaterialIcons name="chat-bubble-outline" size={46} color={theme.colors.outlineVariant} />
                <Text style={styles.emptyTitle}>No messages yet</Text>
                <Text style={styles.emptyText}>
                  {receiver ? `Start a conversation with ${getUserDisplayName(receiver)}.` : 'Type below to send your first message to support.'}
                </Text>
              </View>
            }
          />
        )}
      </View>

      <View style={[styles.inputRow, { paddingBottom: Math.max(insets.bottom, 12), marginBottom: bottomBarOffset }]}>
        <TextInput
          style={styles.input}
          placeholder={receiver ? `Reply to ${getUserDisplayName(receiver)}...` : 'Message support...'}
          placeholderTextColor={theme.colors.outlineVariant}
          value={input}
          onChangeText={setInput}
          editable={!sending}
          multiline
          returnKeyType="send"
          blurOnSubmit={false}
          onSubmitEditing={() => {
            if (input.trim() && !sending) handleSend();
          }}
        />
        <TouchableOpacity style={[styles.sendButton, (!input.trim() || sending) && styles.disabled]} onPress={handleSend} disabled={!input.trim() || sending}>
          {sending ? (
            <ActivityIndicator color={theme.colors.white} size="small" />
          ) : (
            <>
              <MaterialIcons name="send" size={18} color={theme.colors.white} />
              <Text style={styles.sendText}>Send</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  supportHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: theme.spacing.containerPadding, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.divider, backgroundColor: theme.colors.card },
  supportAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)' },
  supportHeaderText: { flex: 1, minWidth: 0 },
  supportTitle: { ...theme.typography.body, color: theme.colors.textPrimary, fontWeight: '800' },
  supportSubtitle: { ...theme.typography.bodySm, color: theme.colors.textSecondary, marginTop: 2 },
  agentStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: theme.spacing.containerPadding, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.colors.divider },
  agentChip: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%', minWidth: 170, borderRadius: theme.radius.xl, borderWidth: 1, borderColor: theme.colors.divider, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: theme.colors.card },
  agentChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  agentChipBody: { flex: 1, minWidth: 0 },
  agentChipTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  agentChipText: { ...theme.typography.bodySm, color: theme.colors.primary, fontWeight: '700' },
  agentChipTextActive: { color: theme.colors.white },
  agentPreview: { ...theme.typography.labelCaps, color: theme.colors.textSecondary, fontSize: 9, lineHeight: 12, marginTop: 1, textTransform: 'none', letterSpacing: 0 },
  agentPreviewActive: { color: theme.colors.white },
  unreadBadge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: theme.colors.error, alignItems: 'center', justifyContent: 'center' },
  unreadText: { color: theme.colors.white, fontSize: 10, fontWeight: '800' },
  messagesPanel: { flex: 1, minHeight: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { ...theme.typography.bodySm, color: theme.colors.textSecondary },
  listContent: { flexGrow: 1, paddingHorizontal: theme.spacing.containerPadding, paddingTop: 14, paddingBottom: 16, gap: 10 },
  bubble: { maxWidth: '82%', borderRadius: theme.radius.xl, padding: 12, borderWidth: 1 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.22)' },
  theirBubble: { alignSelf: 'flex-start', backgroundColor: theme.colors.card, borderColor: theme.colors.divider },
  bubbleText: { ...theme.typography.bodySm, lineHeight: 19 },
  myText: { color: theme.colors.textPrimary },
  theirText: { color: theme.colors.textSecondary },
  messageMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 6 },
  timeText: { ...theme.typography.labelCaps, color: theme.colors.outline, fontSize: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, gap: 10 },
  emptyTitle: { ...theme.typography.body, color: theme.colors.textPrimary, fontWeight: '800' },
  emptyText: { ...theme.typography.bodySm, color: theme.colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 12, paddingTop: 10, backgroundColor: theme.colors.card, borderTopWidth: 1, borderTopColor: theme.colors.divider },
  input: { flex: 1, minHeight: 44, maxHeight: 110, borderRadius: theme.radius.xl, backgroundColor: theme.colors.background, paddingHorizontal: 14, paddingVertical: 10, color: theme.colors.textPrimary, ...theme.typography.bodySm },
  sendButton: { minWidth: 76, height: 44, borderRadius: 22, paddingHorizontal: 14, flexDirection: 'row', gap: 6, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: theme.colors.white, fontWeight: '800', fontSize: 13 },
  disabled: { opacity: 0.55 },
});
