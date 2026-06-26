import os
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify
import requests

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        # Fetch the XML feed with a timeout
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        # Parse the Atom feed
        # The Atom namespace is http://www.w3.org/2005/Atom
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(response.content)
        
        entries = []
        for entry in root.findall('atom:entry', namespaces):
            title_node = entry.find('atom:title', namespaces)
            id_node = entry.find('atom:id', namespaces)
            updated_node = entry.find('atom:updated', namespaces)
            content_node = entry.find('atom:content', namespaces)
            
            # Find the link node with rel="alternate" or just the first link
            link_node = None
            links = entry.findall('atom:link', namespaces)
            for l in links:
                if l.get('rel') == 'alternate':
                    link_node = l
                    break
            if link_node is None and links:
                link_node = links[0]
                
            title = title_node.text if title_node is not None else ""
            entry_id = id_node.text if id_node is not None else ""
            updated = updated_node.text if updated_node is not None else ""
            link = link_node.get('href') if link_node is not None else ""
            content = content_node.text if content_node is not None else ""
            
            entries.append({
                "id": entry_id,
                "title": title,
                "updated": updated,
                "link": link,
                "content": content
            })
            
        return jsonify({
            "success": True,
            "entries": entries
        })
        
    except requests.exceptions.RequestException as e:
        app.logger.error(f"Error fetching release notes: {e}")
        return jsonify({
            "success": False,
            "error": "Failed to fetch release notes from Google Cloud. Please check your network connection."
        }), 500
    except ET.ParseError as e:
        app.logger.error(f"Error parsing release notes XML: {e}")
        return jsonify({
            "success": False,
            "error": "Failed to parse release notes feed XML."
        }), 500
    except Exception as e:
        app.logger.error(f"Unexpected error: {e}")
        return jsonify({
            "success": False,
            "error": "An unexpected error occurred while processing the request."
        }), 500

if __name__ == '__main__':
    # Run the server on port 5000
    app.run(debug=True, port=5000)
