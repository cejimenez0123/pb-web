
async function checkResult(result, fn, err = () => {}) {
  if (result && result.error == null) {
    const { payload } = result;

    if (payload && payload.error == null) {
      return await fn(payload);
    }

    if (payload != null) {
      return await err(payload.error || payload);
    }

    return await fn({});
  }

  if (result != null) {
    const rejected =
      result.payload?.status || result.payload?.message
        ? result.payload
        : result.error;

    return await err(rejected);
  }

  return await err(new Error("Check result error"));
}

export default checkResult;
