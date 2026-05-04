import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import PropTypes from 'prop-types';
import { useNavigation } from '@react-navigation/native';

const Citations = ({ citations }) => {
  const navigation = useNavigation();

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const parts = dateString.split('T');
    if (parts.length === 2) {
      const dateArr = parts[0].split('-');
      let formattedDate = parts[0];
      if (dateArr.length === 3) {
        formattedDate = `${dateArr[2]}/${dateArr[1]}/${dateArr[0].slice(-2)}`;
      }
      
      return `${formattedDate}`;
    }
    return dateString;
  };

  const handlePress = (citation) => {
    if (citation.id) {
      navigation.push('Article', { articleId: citation.id });
    } else if (citation.url) {
      Linking.openURL(citation.url);
    }
  };

  if (!citations || citations.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Sumber</Text>
      {citations.map((citation, index) => (
        <TouchableOpacity
          key={index}
          style={styles.citationItem}
          onPress={() => handlePress(citation)}
          activeOpacity={0.7}
        >
          <View style={styles.citationContent}>
            <Text style={styles.citationNumber}>{index + 1} </Text>
            <Text style={styles.citationTitle} numberOfLines={1} ellipsizeMode="tail">
              {citation.title}
            </Text>
            <Text style={styles.citationMeta}>
              {formatDate(citation.published_date)}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

Citations.propTypes = {
  citations: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      title: PropTypes.string.isRequired,
      published_date: PropTypes.string.isRequired,
      url: PropTypes.string,
    })
  ),
};

Citations.defaultProps = {
  citations: [],
};

const styles = StyleSheet.create({
  container: {
    paddingLeft: 8,
    borderRadius: 8,
    marginVertical: 8,
  },
  header: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 12,
    marginLeft: 13,
  },
  citationItem: {
    backgroundColor: '#BBE0F5',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  citationContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  citationNumber: {
    fontSize: 8,
    fontWeight: '800',
    color: '#6B7280',
    marginRight: 2,
    marginTop: -5,
  },
  citationTitle: {
    fontWeight: '800',
    color: '#6B7280',
    fontSize: 11,
    flex: 1,
    flexShrink: 1,
  },
  citationMeta: {
    fontSize: 11,
    color: '#4B5563',
    flexShrink: 0,
    marginLeft: 1,
  },
});

export default Citations;