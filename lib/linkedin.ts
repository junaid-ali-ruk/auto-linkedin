export async function publishToLinkedIn(accessToken: string, userId: string, content: string) {
    const postData = {
        author: `urn:li:person:${userId}`,
        commentary: content,
        visibility: "PUBLIC",
        distribution: {
            feedDistribution: "MAIN_FEED",
            targetEntities: [],
            thirdPartyDistributionChannels: []
        },
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false
    };

    const response = await fetch("https://api.linkedin.com/rest/posts", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "X-Restli-Protocol-Version": "2.0.0",
            "LinkedIn-Version": "202601", // Updated to a more recent stable version
        },
        body: JSON.stringify(postData),
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => "Unknown error");
        console.error(`LinkedIn API Error: ${response.status} ${response.statusText}`);
        // Log a truncated version of the error text for debugging, ensuring no tokens are leaked if they were somehow in the body
        console.debug("Error details (sanitized):", errorText.substring(0, 500)); 
        throw new Error(`LinkedIn API error: ${response.status} ${response.statusText} - ${errorText.substring(0, 200)}`);
    }

    // LinkedIn Posts API returns 201 Created with the ID in headers usually, or body
    if (response.status === 201) {
        const id = response.headers.get("x-restli-id");
        return { id };
    }

    return await response.json().catch(() => ({}));
}

export async function getUserPosts(accessToken: string, userId: string) {
    const authorUrn = encodeURIComponent(`urn:li:person:${userId}`);
    const response = await fetch(`https://api.linkedin.com/rest/posts?author=${authorUrn}&q=author&count=10`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
            "LinkedIn-Version": "202601",
        },
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => "Unknown error");
        console.error(`LinkedIn API Error (getUserPosts): ${response.status} ${response.statusText}`);
        console.debug("Error details (sanitized):", errorText.substring(0, 500));
        throw new Error(`LinkedIn API error: ${response.status} ${response.statusText} - ${errorText.substring(0, 200)}`);
    }

    return await response.json();
}

export async function getPostEngagement(accessToken: string, postId: string) {
    // LinkedIn socialActions API for likes and comments
    const response = await fetch(`https://api.linkedin.com/rest/socialActions/${postId}`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
            "LinkedIn-Version": "202601",
        },
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => "Unknown error");
        console.error(`LinkedIn API Error (getPostEngagement): ${response.status} ${response.statusText}`);
        console.debug("Error details (sanitized):", errorText.substring(0, 500));
        return { totalLikes: 0, totalComments: 0 };
    }

    const data = await response.json();
    return {
        totalLikes: data.likesSummary?.totalLikes || 0,
        totalComments: data.commentsSummary?.totalComments || 0,
    };
}
