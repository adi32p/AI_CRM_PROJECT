"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { fetchJobResult, fetchJobStatus, uploadCsvFile } from "@/lib/api";
import { JobResultResponse, JobStatusResponse } from "@/types";

type ImportStage = "idle" | "uploading" | "processing" | "done" | "error";

export function useCsvImport() {
  const queryClient = useQueryClient();
  const [jobId, setJobId] = useState<string | null>(null);
  const [stage, setStage] = useState<ImportStage>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: uploadCsvFile,
    onMutate: () => {
      setStage("uploading");
      setErrorMessage(null);
    },
    onSuccess: (data) => {
      setJobId(data.jobId);
      setStage("processing");
    },
    onError: (error: Error) => {
      setStage("error");
      setErrorMessage(error.message);
    },
  });

  const statusQuery = useQuery<JobStatusResponse>({
    queryKey: ["job-status", jobId],
    queryFn: () => fetchJobStatus(jobId as string),
    enabled: Boolean(jobId) && (stage === "processing" || stage === "uploading"),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 1000;
      return data.status === "processing" || data.status === "queued" ? 1200 : false;
    },
  });

  // Advance the stage once polling reports completion or failure.
  const statusData = statusQuery.data;
  useEffect(() => {
    if (statusData?.status === "done" && stage === "processing") {
      setStage("done");
    }
    if (statusData?.status === "error" && stage === "processing") {
      setStage("error");
      setErrorMessage(statusData.error ?? "AI extraction failed.");
    }
  }, [statusData, stage]);

  const resultQuery = useQuery<JobResultResponse>({
    queryKey: ["job-result", jobId],
    queryFn: () => fetchJobResult(jobId as string),
    enabled: Boolean(jobId) && stage === "done",
  });

  const reset = useCallback(() => {
    setJobId(null);
    setStage("idle");
    setErrorMessage(null);
    queryClient.removeQueries({ queryKey: ["job-status"] });
    queryClient.removeQueries({ queryKey: ["job-result"] });
  }, [queryClient]);

  const confirmImport = useCallback(
    (file: File) => {
      uploadMutation.mutate(file);
    },
    [uploadMutation]
  );

  return {
    stage,
    errorMessage,
    status: statusData,
    result: resultQuery.data,
    isResultLoading: resultQuery.isLoading,
    confirmImport,
    reset,
  };
}
