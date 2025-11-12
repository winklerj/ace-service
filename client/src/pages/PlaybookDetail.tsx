import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { api } from "../api/client";

export default function PlaybookDetail() {
  const { playbookId } = useParams<{ playbookId: string }>();
  const queryClient = useQueryClient();

  const {
    data: playbookData,
    isLoading: isLoadingPlaybook,
    error: playbookError,
  } = useQuery({
    queryKey: ["playbook", playbookId],
    queryFn: async () => {
      const response = await api.getPlaybook(playbookId!);
      return response.data;
    },
    enabled: !!playbookId,
  });

  const {
    data: bulletsData,
    isLoading: isLoadingBullets,
    error: bulletsError,
  } = useQuery({
    queryKey: ["bullets", playbookId],
    queryFn: async () => {
      const response = await api.getBullets(playbookId!);
      return response.data;
    },
    enabled: !!playbookId,
  });

  const deleteBulletMutation = useMutation({
    mutationFn: (bulletId: string) => api.deleteBullet(playbookId!, bulletId),
    onSuccess: () => {
      // Invalidate and refetch bullets after deletion
      queryClient.invalidateQueries({ queryKey: ["bullets", playbookId] });
    },
  });

  if (!playbookId) {
    return (
      <div className="text-center py-12 text-red-600">Invalid playbook ID</div>
    );
  }

  if (isLoadingPlaybook || isLoadingBullets) {
    return <div className="text-center py-12">Loading playbook...</div>;
  }

  if (playbookError || bulletsError) {
    return (
      <div className="text-center py-12 text-red-600">
        Error loading playbook
      </div>
    );
  }

  const handleDeleteBullet = (bulletId: string) => {
    if (
      window.confirm(
        "Are you sure you want to delete this bullet? This action cannot be undone.",
      )
    ) {
      deleteBulletMutation.mutate(bulletId);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="text-indigo-600 hover:text-indigo-900 text-sm mb-4 inline-block"
      >
        ← Back to Playbooks
      </Link>

      <div className="mt-6">
        <h1 className="text-2xl font-semibold text-gray-900">
          {playbookData?.playbook.name || "Unnamed Playbook"}
        </h1>
        <p className="mt-2 text-sm text-gray-700">
          ID:{" "}
          <span className="font-mono text-xs">{playbookData?.playbook.id}</span>
        </p>
        {playbookData?.playbook.description && (
          <p className="mt-2 text-sm text-gray-600">
            {playbookData.playbook.description}
          </p>
        )}
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Bullets</h2>
        <div className="space-y-4">
          {bulletsData?.bullets.map((bullet) => (
            <div key={bullet.id} className="bg-white shadow rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{bullet.content}</p>
                  <div className="mt-2 flex gap-4 text-xs text-gray-500">
                    <span>Helpful: {bullet.bullet_metadata.helpful_count}</span>
                    <span>Harmful: {bullet.bullet_metadata.harmful_count}</span>
                    <span>Neutral: {bullet.bullet_metadata.neutral_count}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <span className="text-xs text-gray-400 font-mono">
                    {bullet.id.substring(0, 8)}...
                  </span>
                  <button
                    onClick={() => handleDeleteBullet(bullet.id)}
                    disabled={deleteBulletMutation.isPending}
                    className="text-red-600 hover:text-red-800 disabled:text-gray-400 disabled:cursor-not-allowed"
                    title="Delete bullet"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
          {bulletsData?.bullets.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No bullets found for this playbook.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
