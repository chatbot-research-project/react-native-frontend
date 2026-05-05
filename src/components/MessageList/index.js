import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Platform,
  Dimensions,
  Linking,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useNavigation } from '@react-navigation/native';
import Citations from '../Citations';
import NewChatButton from '../NewChatButton';
import Markdown from 'react-native-markdown-display';
import { formatMarkdownWithCitations } from '../../utils/citationFormatter';

// Extract raw text content from a markdown AST node
const getTextContent = (node) => {
  if (node.content) return node.content;
  if (node.children) return node.children.map(child => getTextContent(child)).join('');
  return '';
};

const MessageList = ({
  messages = [],
  loading,
  streamingText = '', // NEW
  scrollViewRef,
  onNewChat
}) => {
  const navigation = useNavigation();

  // Handle link presses in markdown: navigate to Article screen if the URL matches a citation
  const handleLinkPress = useCallback((url, citations) => {
    if (citations && citations.length > 0) {
      const match = citations.find(c => {
        if (!c.url) return false;
        return url === c.url || url.includes(c.url) || c.url.includes(url);
      });
      if (match?.id) {
        navigation.push('Article', { articleId: match.id });
        return false;
      }
    }
    // No matching citation — open in browser
    Linking.openURL(url);
    return false;
  }, [navigation]);
  // Dynamic padding: add space when bot is generating, remove when done
  const isGenerating = loading || streamingText.length > 0;
  const screenHeight = Dimensions.get('window').height;

  // Calculate dynamic padding based on screen height (percentage-based)
  const dynamicPadding = screenHeight * 0.15; // 15% of screen height as empty space below

  // Scroll to position the last user message near the top when bot is generating
  useEffect(() => {
    if (isGenerating && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === 'user') {
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    }
  }, [isGenerating, messages]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <NewChatButton onNewChat={onNewChat} />
      </View>

      <KeyboardAwareScrollView
        style={styles.chatContainer}
        contentContainerStyle={[
          styles.scrollContent,
          isGenerating && { paddingBottom: dynamicPadding } // Dynamic padding based on screen size
        ]}
        ref={scrollViewRef}
        keyboardShouldPersistTaps="handled"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
        showsVerticalScrollIndicator={false}>
        {messages.map((message, index) => (
          <React.Fragment key={index}>
            <View
              style={[
                styles.messageBubble,
                message.role === 'user' ? styles.userBubbleContainer : styles.botBubbleContainer,
              ]}>
              {message.role === 'user' ? (
                <View style={styles.userBubble}>
                  <Text style={styles.userText}>{message.content}</Text>
                </View>
              ) : (
                <View style={styles.botBubble}>
                  <Markdown
                    style={markdownStyles}
                    onLinkPress={(url) => handleLinkPress(url, message.citations)}
                    rules={{
                      strong: (node, children, parent, styles) => {
                        const text = getTextContent(node).trim();
                        const normalize = (t) => t?.toLowerCase().trim().replace(/\s+/g, ' ') || '';
                        const matchingCitation = message.citations?.find(c => {
                          const ct = normalize(c.title);
                          const bt = normalize(text);
                          if (!ct || !bt) return false;
                          return ct === bt || ct.includes(bt) || bt.includes(ct);
                        });

                        if (matchingCitation?.id) {
                          return (
                            <Text
                              key={node.key}
                              style={styles.strong}
                              onPress={() => navigation.push('Article', { articleId: matchingCitation.id })}
                            >
                              {children}
                            </Text>
                          );
                        }

                        return (
                          <Text key={node.key} style={styles.strong}>
                            {children}
                          </Text>
                        );
                      },
                    }}
                  >
                    {formatMarkdownWithCitations(message.content)}
                  </Markdown>
                </View>
              )}
            </View>
            {message.role !== 'user' && message.citations && message.citations.length > 0 && (
              <View style={styles.citationsWrapper}>
                <Citations citations={message.citations} />
              </View>
            )}
          </React.Fragment>
        ))}

        {/* Show streaming text during typewriter effect as plain text to avoid mid-token markdown glitches */}
        {streamingText && (
          <View style={[styles.messageBubble, styles.botBubbleContainer]}>
            <View style={styles.botBubble}>
              <Text style={styles.streamingText}>{streamingText}<Text style={styles.cursor}> |</Text></Text>
            </View>
          </View>
        )}

        {loading && !streamingText && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Memproses...</Text>
            <ActivityIndicator size="small" color="#666" style={styles.loadingSpinner} />
          </View>
        )}

        {/* AI Disclaimer - only show when not generating */}
        {!isGenerating && messages.length > 0 && (
          <View style={styles.disclaimerContainer}>
            <Text style={styles.disclaimerText}>
              AI dapat membuat kesalahan. Harap verifikasi jawaban secara teliti.
            </Text>
          </View>
        )}

      </KeyboardAwareScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#DFE8ED' },
  chatContainer: { flex: 1, paddingRight: 10, paddingLeft: 18 },

  scrollContent: {
    flexGrow: 1,
  },

  // header
  header: { alignItems: 'flex-end', paddingTop: 8, paddingBottom: 16, paddingRight: 22, backgroundColor: '#DFE8ED' },

  // bubble
  messageBubble: { marginBottom: 10, maxWidth: '90%' },
  userBubbleContainer: { alignSelf: 'flex-end', marginRight: 12, },
  botBubbleContainer: { alignSelf: 'flex-start' },
  userBubble: { backgroundColor: '#D1D6D8', padding: 12, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 12 },
  botBubble: { paddingLeft: 20, paddingVertical: 16, },
  userText: { color: '#365774', fontSize: 14, lineHeight: 20 },
  streamingText: { color: '#706D6D', fontSize: 14, lineHeight: 22 },

  cursor: {
    color: '#256196',
    fontWeight: '700',
  },

  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    alignSelf: 'flex-start',
    marginLeft: 16,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 8,
    marginBottom: 20,
  },
  loadingSpinner: {
    marginBottom: 20,
  },
  citationsWrapper: {
    alignSelf: 'flex-start',
    width: '90%',
    marginBottom: 10,
  },
  disclaimerContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

const markdownStyles = StyleSheet.create({
  // Base text — no fontWeight so bold/strong can override properly
  body: {
    color: '#706D6D',
    fontSize: 14,
    lineHeight: 22,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 10,
  },

  // Headings
  heading1: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C4A6E',
    marginTop: 16,
    marginBottom: 8,
    lineHeight: 30,
  },
  heading2: {
    fontSize: 19,
    fontWeight: '700',
    color: '#2C4A6E',
    marginTop: 14,
    marginBottom: 6,
    lineHeight: 26,
  },
  heading3: {
    fontSize: 16,
    fontWeight: '700',
    color: '#365774',
    marginTop: 12,
    marginBottom: 6,
    lineHeight: 24,
  },
  heading4: {
    fontSize: 15,
    fontWeight: '700',
    color: '#365774',
    marginTop: 10,
    marginBottom: 4,
  },
  heading5: {
    fontSize: 14,
    fontWeight: '700',
    color: '#365774',
    marginTop: 8,
    marginBottom: 4,
  },
  heading6: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B6882',
    marginTop: 8,
    marginBottom: 4,
  },

  // Emphasis
  strong: {
    fontWeight: '700',
    color: '#365774',
  },
  em: {
    fontStyle: 'italic',
  },
  s: {
    textDecorationLine: 'line-through',
  },

  // Lists
  list_item: {
    marginVertical: 3,
  },
  bullet_list: {
    marginBottom: 8,
    paddingLeft: 4,
  },
  ordered_list: {
    marginBottom: 8,
    paddingLeft: 4,
  },
  bullet_list_icon: {
    color: '#256196',
    fontWeight: '700',
    marginTop: 2,
  },
  ordered_list_icon: {
    color: '#256196',
    fontWeight: '700',
    marginTop: 2,
  },

  // Blockquote
  blockquote: {
    backgroundColor: '#E8F0F7',
    borderLeftWidth: 4,
    borderLeftColor: '#256196',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginVertical: 8,
    borderRadius: 4,
  },

  // Horizontal rule
  hr: {
    backgroundColor: '#C5D4E0',
    height: 1,
    marginVertical: 12,
  },

  // Links
  link: {
    color: '#256196',
    textDecorationLine: 'underline',
    fontWeight: '500',
  },

  // Inline code (used for citation superscripts)
  code_inline: {
    color: '#256196',
    fontWeight: '700',
    backgroundColor: 'transparent',
    fontSize: 11,
  },

  // Code blocks
  fence: {
    backgroundColor: '#F0F4F8',
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#D1DCE8',
  },
  code_block: {
    backgroundColor: '#F0F4F8',
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: '#2C4A6E',
  },

  // Table
  table: {
    borderWidth: 1,
    borderColor: '#C5D4E0',
    borderRadius: 6,
    marginVertical: 10,
    overflow: 'hidden',
  },
  thead: {
    backgroundColor: '#256196',
  },
  th: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
    padding: 8,
    textAlign: 'left',
  },
  tr: {
    borderBottomWidth: 1,
    borderBottomColor: '#DDE8EF',
  },
  td: {
    fontSize: 13,
    color: '#4B5563',
    padding: 8,
  },
});

export default MessageList;