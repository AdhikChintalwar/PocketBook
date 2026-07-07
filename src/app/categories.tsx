import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { CategoryPill } from '@/components/CategoryPill';
import { EmptyState } from '@/components/EmptyState';
import { Input } from '@/components/Input';
import { Screen, useScreenInsets } from '@/components/Screen';
import { AppColors } from '@/constants/colors';
import { useCategoryStore } from '@/store/useCategoryStore';
import type { Category, TransactionType } from '@/types';

const CATEGORY_COLORS = ['#2563EB', '#10B981', '#F97316', '#EC4899', '#8B5CF6', '#EF4444', '#64748B'];

export default function CategoriesScreen() {
  const { categories, loadCategories, add, update, remove } = useCategoryStore();
  const { bottomPadding } = useScreenInsets();
  const [filter, setFilter] = useState<TransactionType>('expense');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories]),
  );

  const filtered = categories.filter((c) => c.type === filter);

  const resetForm = () => {
    setName('');
    setColor(CATEGORY_COLORS[0]);
    setEditing(null);
    setShowForm(false);
  };

  const startEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    setColor(category.color ?? CATEGORY_COLORS[0]);
    setFilter(category.type);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Category name is required.');
      return;
    }
    try {
      if (editing) {
        await update(editing.id, name.trim(), editing.icon, color);
      } else {
        await add(name.trim(), filter, 'HelpCircle', color);
      }
      resetForm();
    } catch {
      Alert.alert('Error', 'Failed to save category.');
    }
  };

  const handleDelete = (category: Category) => {
    Alert.alert('Delete Category', `Delete "${category.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove(category.id);
          } catch (error) {
            Alert.alert(
              'Cannot Delete',
              error instanceof Error ? error.message : 'This category has transactions.',
            );
          }
        },
      },
    ]);
  };

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.header}>
        <View style={styles.filters}>
          {(['expense', 'income'] as TransactionType[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setFilter(t)}
              style={[styles.filterBtn, filter === t && styles.filterActive]}>
              <AppText
                variant="caption"
                color={filter === t ? AppColors.primary : AppColors.textSecondary}
                style={styles.filterText}>
                {t === 'expense' ? 'Expense' : 'Income'}
              </AppText>
            </Pressable>
          ))}
        </View>
        <AppButton
          title={showForm ? 'Cancel' : 'Add Category'}
          variant={showForm ? 'ghost' : 'primary'}
          onPress={() => (showForm ? resetForm() : setShowForm(true))}
        />
      </View>

      {showForm ? (
        <View style={styles.form}>
          <Input label="Name" value={name} onChangeText={setName} placeholder="Category name" />
          <AppText variant="caption" style={styles.label}>
            Color
          </AppText>
          <View style={styles.colorRow}>
            {CATEGORY_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotActive,
                ]}
              />
            ))}
          </View>
          <AppButton title={editing ? 'Update Category' : 'Create Category'} onPress={handleSave} />
        </View>
      ) : null}

      <FlatList
        style={styles.list}
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        ListEmptyComponent={
          <EmptyState title="No categories" message="Add a category for this type." />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => startEdit(item)} onLongPress={() => handleDelete(item)}>
            <Card style={styles.categoryCard}>
              <CategoryPill name={item.name} icon={item.icon} color={item.color} />
              <AppText variant="caption" style={styles.hint}>
                Tap to edit · Long press to delete
              </AppText>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppColors.card,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  filterActive: {
    borderColor: AppColors.primary,
    backgroundColor: AppColors.primaryLight,
  },
  filterText: {
    fontWeight: '600',
  },
  form: {
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 12,
  },
  label: {
    fontWeight: '500',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 10,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorDotActive: {
    borderWidth: 3,
    borderColor: AppColors.text,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    gap: 10,
    flexGrow: 1,
  },
  categoryCard: {
    gap: 8,
  },
  hint: {
    marginTop: 4,
  },
});
