import { View, Text, ActivityIndicator, RefreshControl, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIncidents } from '../../hooks/incidents';
import { useAuthStore } from '../../store/authStore';
import { IncidentCard } from '../../components/IncidentCard';
import SkeletonCard from '../../components/SkeletonCard';
import { IncidentWithDetails } from '../../types/incident';

export default function FeedScreen() {
  const session = useAuthStore((s) => s.session);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useIncidents();

  const incidents: IncidentWithDetails[] = data?.pages.flat() ?? [];

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>

      <View
        className="h-[52px] border-b border-separator flex-row items-center justify-between px-5"
        style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}
      >
        <Text className="font-display-bold text-2xl text-forest italic" style={{ letterSpacing: -0.4 }}>
          {'¿Dónde están '}
          <Text className="text-leaf" style={{ fontStyle: 'normal' }}>mis árboles?</Text>
        </Text>
      </View>

      {(session === undefined || isLoading) && (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          scrollEnabled={false}
        >
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </ScrollView>
      )}

      {session !== undefined && isError && (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="font-body text-sm text-text-secondary text-center mb-4">
            No se pudo cargar el feed.
          </Text>
          <TouchableOpacity onPress={() => refetch()}>
            <Text className="font-body-semibold text-sm text-leaf">Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      {session !== undefined && !isLoading && !isError && (
        <FlatList
          data={incidents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <IncidentCard item={item} />}
          onEndReached={() => { if (hasNextPage && !isFetchingNextPage) fetchNextPage(); }}
          onEndReachedThreshold={0.6}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching && !isFetchingNextPage}
              onRefresh={refetch}
              tintColor="#5b8c3a"
              colors={['#5b8c3a']}
            />
          }
          ListEmptyComponent={
            <View className="items-center justify-center px-8 pt-20">
              <Text style={{ fontSize: 48, opacity: 0.4, marginBottom: 16 }}>🌳</Text>
              <Text className="font-display-semibold text-2xl text-forest text-center mb-2">
                Sin incidencias
              </Text>
              <Text className="font-body text-sm text-muted-green text-center leading-5">
                Aún no hay incidencias validadas.{'\n'}¡Sé el primero en reportar una!
              </Text>
            </View>
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View className="py-5">
                <ActivityIndicator color="#5b8c3a" />
              </View>
            ) : null
          }
        />
      )}

    </SafeAreaView>
  );
}
