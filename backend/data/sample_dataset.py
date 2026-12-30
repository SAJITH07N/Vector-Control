"""Built-in demo dataset: the "Customer Support Knowledge Base" from the
product spec (section 12, Dataset 1 — the primary benchmark). Bundled so the
whole platform is demoable the moment the backend starts, with zero upload
step required. Swap in your own CSV via /api/datasets/upload later.
"""

SAMPLE_DOCUMENTS = [
    {"text": "How can I get a refund for a damaged product?", "category": "Refund"},
    {"text": "Refund policy for damaged deliveries", "category": "Refund"},
    {"text": "I want my money back for a broken item", "category": "Refund"},
    {"text": "Request a refund for an incorrect order", "category": "Refund"},
    {"text": "Refund status for my recent return", "category": "Refund"},
    {"text": "Urgent refund request for a defective product", "category": "Refund"},

    {"text": "How to exchange an unused product", "category": "Exchange"},
    {"text": "Exchange a product for a different size", "category": "Exchange"},
    {"text": "Can I swap my order for another item", "category": "Exchange"},
    {"text": "Exchange policy for unopened items", "category": "Exchange"},
    {"text": "Request to exchange a wrong item received", "category": "Exchange"},

    {"text": "Cancel an existing order", "category": "Cancellation"},
    {"text": "How do I cancel my purchase", "category": "Cancellation"},
    {"text": "Cancel order before it ships", "category": "Cancellation"},
    {"text": "Request to cancel a subscription", "category": "Cancellation"},
    {"text": "Cancellation policy for recent orders", "category": "Cancellation"},

    {"text": "Report a damaged delivery", "category": "Complaint"},
    {"text": "My package arrived broken", "category": "Complaint"},
    {"text": "Complaint about late delivery", "category": "Complaint"},
    {"text": "Product quality complaint", "category": "Complaint"},
    {"text": "Critical delivery issue needs immediate attention", "category": "Complaint"},
    {"text": "High-priority customer complaint about packaging", "category": "Complaint"},

    {"text": "Track my current shipment", "category": "Tracking"},
    {"text": "Where is my order right now", "category": "Tracking"},
    {"text": "Shipment tracking number not working", "category": "Tracking"},
    {"text": "Check delivery status of my package", "category": "Tracking"},
    {"text": "Track my parcel location", "category": "Tracking"},

    {"text": "General product enquiry about specifications", "category": "General"},
    {"text": "Routine information request about store hours", "category": "General"},
    {"text": "Non-urgent delivery question", "category": "General"},
    {"text": "Low-priority customer feedback", "category": "General"},
    {"text": "General question about account settings", "category": "General"},
]

# Fixed benchmark queries, taken directly from the spec's section 8.1 example,
# used as the labelled evaluation set for every experiment.
SAMPLE_QUERIES = [
    {"query": "Damaged product refund", "expected_category": "Refund"},
    {"query": "Exchange an unused product", "expected_category": "Exchange"},
    {"query": "Track my parcel", "expected_category": "Tracking"},
    {"query": "Cancel my purchase", "expected_category": "Cancellation"},
    {"query": "Late delivery complaint", "expected_category": "Complaint"},
]

# Default contrastive example set for the Vector Studio "urgency" preset,
# matching the spec's section 7.1 example exactly.
DEFAULT_POSITIVE_EXAMPLES = [
    "Urgent refund request for a defective product",
    "Immediate technical assistance needed",
    "Critical delivery issue needs immediate attention",
    "High-priority customer complaint about packaging",
]
DEFAULT_NEGATIVE_EXAMPLES = [
    "General product enquiry about specifications",
    "Routine information request about store hours",
    "Non-urgent delivery question",
    "Low-priority customer feedback",
]
