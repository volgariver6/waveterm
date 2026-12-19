// Copyright 2025, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package cmd

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"
	"github.com/wavetermdev/waveterm/pkg/wshrpc"
	"github.com/wavetermdev/waveterm/pkg/wshrpc/wshclient"
	"github.com/wavetermdev/waveterm/pkg/wshutil"
)

var notifyTitle string
var notifySilent bool
var notifyMagnified bool

var setNotifyCmd = &cobra.Command{
	Use:     "notify <message> [-t <title>] [-s]",
	Short:   "create a notification",
	Args:    cobra.ExactArgs(1),
	RunE:    notifyRun,
	PreRunE: preRunSetupRpcClient,
}

func init() {
	setNotifyCmd.Flags().StringVarP(&notifyTitle, "title", "t", "Wsh Notify", "the notification title")
	setNotifyCmd.Flags().BoolVarP(&notifySilent, "silent", "s", false, "whether or not the notification sound is silenced")
	setNotifyCmd.Flags().BoolVarP(&notifyMagnified, "magnified", "m", false, "magnify the target block when the notification is clicked")
	rootCmd.AddCommand(setNotifyCmd)
}

func notifyRun(cmd *cobra.Command, args []string) (rtnErr error) {
	defer func() {
		sendActivity("notify", rtnErr == nil)
	}()
	message := args[0]
	notificationOptions := buildNotifyOptions(message, notifyTitle, notifySilent, notifyMagnified)
	err := wshclient.NotifyCommand(RpcClient, *notificationOptions, &wshrpc.RpcOpts{Timeout: 2000, Route: wshutil.ElectronRoute})
	if err != nil {
		return fmt.Errorf("sending notification: %w", err)
	}
	return nil
}

func buildNotifyOptions(message string, title string, silent bool, magnified bool) *wshrpc.WaveNotificationOptions {
	return &wshrpc.WaveNotificationOptions{
		Title:       title,
		Body:        message,
		Silent:      silent,
		Magnified:   magnified,
		WorkspaceId: os.Getenv("WAVETERM_WORKSPACEID"),
		TabId:       os.Getenv("WAVETERM_TABID"),
		BlockId:     os.Getenv("WAVETERM_BLOCKID"),
	}
}
