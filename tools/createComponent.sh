#!/bin/bash

if [ "$2" == "--type=page" ]
then
  npx generate-react-cli component $1 --type=page
else
  npx generate-react-cli component $1
fi