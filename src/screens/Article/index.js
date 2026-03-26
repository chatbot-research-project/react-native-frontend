import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  SafeAreaView, 
  ActivityIndicator, 
  Image 
} from 'react-native';
import { getArticleDetails } from '../../api';

// A simple utility to strip HTML tags if the content is returned as HTML text
const stripHtml = (html) => html ? html.replace(/<[^>]+>/g, '') : '';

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
      setArticle(data);
      setLoading(false);
    };

    fetchArticle();
  }, [articleId]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Article Details</Text>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading article...</Text>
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
                    By {article.author.map((a) => a.name || a).join(', ')}
                  </Text>
                )}
                {article.published_date && (
                  <Text style={styles.date}>{article.published_date}</Text>
                )}
              </View>

              <Text style={styles.body}>
                {stripHtml(article.content)}
              </Text>
            </View>
          </ScrollView>
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.errorText}>Could not load the article.</Text>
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
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    elevation: 2,
    backgroundColor: '#f9f9f9',
  },
  backButton: {
    marginRight: 15,
    padding: 5,
  },
  backText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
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
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  author: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  date: {
    fontSize: 14,
    color: '#999',
  },
  body: {
    fontSize: 16,
    lineHeight: 26,
    color: '#333',
  },
});