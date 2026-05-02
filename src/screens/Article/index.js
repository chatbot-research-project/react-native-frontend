import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  Image 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getArticleDetails } from '../../api';
import { TopBar } from '../../components';
import { formatArticleDetail } from '../../utils/articleFormatter';

// Helper to clean HTML and render basic markdown (like bolding and line breaks)
const renderFormattedText = (htmlContent) => {
  if (!htmlContent) return null;

  // 1. Convert HTML line breaks/paragraphs to literal \n
  let text = htmlContent.replace(/<br\s*[\/]?>/gi, '\n');
  text = text.replace(/<\/p>/gi, '\n\n');
  text = text.replace(/<p[^>]*>/gi, '');
  
  // 2. Remove any remaining HTML tags
  text = text.replace(/<[^>]+>/g, '');
  
  // 3. Unescape common HTML entities
  text = text.replace(/&nbsp;/g, ' ')
             .replace(/&amp;/g, '&')
             .replace(/&quot;/g, '"')
             .replace(/&lt;/g, '<')
             .replace(/&gt;/g, '>')
             .replace(/&#39;/g, "'");

  // 4. Trim leading/trailing spaces from each line, then clean up excessive newlines
  text = text.split('\n').map(line => line.trim()).join('\n');
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  // 5. Basic parser for markdown bold (**text**)
  const parts = text.split(/(\*\*.*?\*\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Text key={index} style={{ fontWeight: 'bold' }}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    return <Text key={index}>{part}</Text>;
  });
};

const Article = ({ route, navigation }) => {
  // Extract articleId from navigation route params
  const { articleId } = route?.params || {};
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!articleId) return;

    const fetchArticle = async () => {
      setLoading(true);
      const data = await getArticleDetails(articleId);
      const formattedData = formatArticleDetail(data);
      setArticle(formattedData);
      setLoading(false);
    };

    fetchArticle();
  }, [articleId]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <TopBar onBackPress={() => navigation.goBack()} />

        {/* Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#256196" />
            <Text style={styles.loadingText}>Memuat artikel...</Text>
          </View>
        ) : article ? (
          <ScrollView contentContainerStyle={styles.content}>
            {article.photo_url && (
              <Image source={{ uri: article.photo_url }} style={styles.image} resizeMode="cover" />
            )}
            
            <View style={styles.textContainer}>
              <Text style={styles.title}>{article.title}</Text>
              
              <View style={styles.metaRow}>
                {article.author && article.author.length > 0 && (
                  <Text style={styles.author}>
                    {article.author.map((a) => a.name || a).join(', ')}
                  </Text>
                )}
                {article.published_date && (
                  <Text style={styles.date}>{article.published_date}</Text>
                )}
              </View>

              <Text style={styles.body}>
                {renderFormattedText(article.content)}
              </Text>
            </View>
          </ScrollView>
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.errorText}>Tidak dapat memuat artikel.</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

export default Article;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#DFE8ED',
  },
  container: {
    flex: 1,
    backgroundColor: '#DFE8ED',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#706D6D',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
  },
  content: {
    paddingBottom: 40,
  },
  image: {
    width: '100%',
    height: 250,
  },
  textContainer: {
    padding: 30,
    backgroundColor: '#DFE8ED',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#365774',
    marginBottom: 12,
    lineHeight: 30,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(54, 87, 116, 0.15)',
    paddingBottom: 10,
  },
  author: {
    fontSize: 13,
    color: '#256196',
    fontWeight: '600',
  },
  date: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  body: {
    fontSize: 15,
    lineHeight: 26,
    color: '#706D6D',
    fontWeight: '500',
    textAlign: 'left',
  },
});