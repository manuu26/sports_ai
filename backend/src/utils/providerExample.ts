import { createReadStream } from 'fs';
import axios from 'axios';

export const callProviderExample = async (filePath: string, providerUrl: string, apiKey: string) => {
  const formData = new FormData();
  formData.append('file', createReadStream(filePath));

  const response = await axios.post(providerUrl, formData, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};
