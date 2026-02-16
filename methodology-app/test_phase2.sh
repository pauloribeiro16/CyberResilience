#!/bin/bash

# Base URL
API_URL="http://localhost:3001/api"

echo "1. Creating a test project..."
curl -s -X POST "$API_URL/projects" -H "Content-Type: application/json" -d '{"name":"Test Project Phase 2"}' > /dev/null

echo "2. Testing Add Goal Item..."
RESPONSE=$(curl -s -X POST "$API_URL/add-goal-item" -H "Content-Type: application/json" -d '{
  "type": "privacy",
  "item": {
    "goal": "Test Goal",
    "description": "Test Description",
    "metric": "Test Metric"
  }
}')
echo "Add Response: $RESPONSE"

echo "3. Testing Update Goal Item..."
# Assuming ID "1" was generated or using index 0
RESPONSE=$(curl -s -X POST "$API_URL/update-goal-item" -H "Content-Type: application/json" -d '{
  "type": "privacy",
  "index": 0,
  "item": {
    "id": "1",
    "goal": "Updated Goal",
    "description": "Updated Description",
    "metric": "Updated Metric"
  }
}')
echo "Update Response: $RESPONSE"

echo "4. Testing Get Case Data (Verify)..."
DATA=$(curl -s "$API_URL/case-data")
if [[ $DATA == *"Updated Goal"* ]]; then
  echo "SUCCESS: Updated Goal found in case data."
else
  echo "FAILURE: Updated Goal NOT found."
  echo "Data preview: ${DATA:0:200}"
fi

echo "5. Testing Delete Goal Item..."
curl -s -X POST "$API_URL/delete-goal-item" -H "Content-Type: application/json" -d '{
  "type": "privacy",
  "index": 0
}' > /dev/null

DATA=$(curl -s "$API_URL/case-data")
if [[ $DATA == *"Updated Goal"* ]]; then
  echo "FAILURE: Goal still exists after delete."
else
  echo "SUCCESS: Goal deleted successfully."
fi
